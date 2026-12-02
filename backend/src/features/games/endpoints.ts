import z from "zod"
import { getTrueColor } from "@lib/logger"
import { compressImage } from "@lib/images"
import { getApiError, type ReqCtx } from "@fet/server"
import logInfo, { logColorInfo } from "@fet/loggers/logInfo"
import { logColorPositive } from "@fet/loggers/log"
import { Account } from "@fet/auth/account"
import { getAccountVotes, getEditionVoters, saveVotes } from "./votes"
import { LEVEL_POINTS, MAX_BONUSES, POSITION_STEPS, QUALITY_WEIGHTS, VIOLATION_FACTORS, VIOLATION_KINDS, calculateResults } from "./results"
import { GAME_LINK_KINDS, GAME_SLUG_PATTERN, findOutdatedThumbnails, getEditionGames, getGameThumbnail, saveEditionGames, saveGameThumbnail, type GameId } from "./games"
import { getAllEditions, getCurrentEdition, getEdition, isVotingOpen, saveEdition, type Edition } from "./edition"
import { getAccountComments, saveComment } from "./comments"
import { categories } from "./categories"
import type { AuthReqCtx } from "@fet/auth"
import "./permissions"

const MAX_THUMBNAIL_BYTES = 2 * 1024 * 1024

/** A SHA-256 in hex, of a thumbnail's file as it is uploaded */
const THUMBNAIL_HASH_PATTERN = /^[0-9a-f]{64}$/

const CURRENT_JAM = `@current`

const datetimeScheme = z.iso.datetime({ offset:true }).transform( value => new Date( value ) )
const editionScheme = z.object({
  theme: z.string().trim().min( 1 ),
  extraThemes: z.array( z.string().trim().min( 1 ) ).default([]),
  startsAt: datetimeScheme,
  endsAt: datetimeScheme,
  assets: z.string().trim().min( 1 ),
  gameTraits: z.array( z.string().trim().min( 1 ) ).default([]),
  description: z.string().trim().min( 1 ).nullable().default( null ),
  votingOpenUntil: z.union([ z.boolean(), datetimeScheme ]),
}).refine( edition => edition.startsAt < edition.endsAt, { message:`startsAt must be before endsAt` } )

const gameLinkScheme = z.object({ kind:z.enum( GAME_LINK_KINDS ), uri:z.url({ protocol:/^https$/ }) })
const gamesScheme = z.object({
  games: z.array( z.object({
    slug: z.string().regex( GAME_SLUG_PATTERN ),
    authorDiscordId: z.string().regex( /^\d+$/ ),
    name: z.string().trim().min( 1 ),
    description: z.string().trim().min( 1 ).nullable().default( null ),
    links: z.tuple( [ gameLinkScheme ], gameLinkScheme ),
    thumbnailHash: z.string().regex( THUMBNAIL_HASH_PATTERN ).optional(),
  }) ).refine( games => new Set( games.map( game => game.slug ) ).size === games.length, { message:`Slugs must be unique` } ),
})

const gameIdScheme = z.string().min( 1 ).transform( id => id as GameId )

const votesScheme = z.object({
  votes: z.record(
    z.string().min( 1 ),
    z.record(
      z.string().regex( /^\d*/ ),
      z.array( gameIdScheme ),
    ),
  ),
})

const violationsScheme = z.array( z.tuple([
  gameIdScheme,
  z.enum( VIOLATION_KINDS ),
]) ).transform( entries => Object.fromEntries( entries ) )

const commentScheme = z.object({
  gameId: gameIdScheme,
  comment: z.string(),
})



/* *
 * Jams */


export async function getGamejamsEndpoint() {
  return Response.json({ gamejams:getAllEditions() })
}

/** The jam `:number`; `@current` is the running one, null before the first (not an error: the site shows "none yet") */
export async function getGamejamEndpoint({ req }:ReqCtx<`/api/v1/gamejams/:number`>) {
  if (req.params.number === CURRENT_JAM) return Response.json({ gamejam:getCurrentEdition() })

  const jam = findJam( req.params.number )
  if (jam instanceof Response) return jam

  return Response.json({ gamejam:jam })
}

/** Creates or replaces the jam `:number` (a number, not `@current`); needs `gamejams.manage` */
export async function updateGamejamEndpoint({ req, account }:AuthReqCtx<`/api/v1/gamejams/:number`>) {
  const number = parseId( req.params.number )
  if (number === null) return getApiError( `BAD_REQUEST`, 400 )

  const body = await req.json().catch( () => null )
  const parsed = editionScheme.safeParse( body )
  if (!parsed.success) return getApiError( `BAD_REQUEST`, 400, z.prettifyError( parsed.error ) )

  const gamejam = { number, ...parsed.data }

  saveEdition( gamejam )
  logInfo( { value:account.name, color:logColorInfo }, ` saved CactuJam #${number}` )

  return Response.json({ gamejam })
}

export async function getGamejamCategoriesEndpoint({ req }:ReqCtx<`/api/v1/gamejams/:number/categories`>) {
  const jam = findJam( req.params.number )
  if (jam instanceof Response) return jam

  return Response.json({ categories:categories.map( category => ({ ...category, positionStep:POSITION_STEPS[ category.name ] ?? 0 }) ) })
}



/* *
 * Games */


/** The games of the jam `:number`, in the order they were added */
export async function getGamejamGamesEndpoint({ req }:ReqCtx<`/api/v1/gamejams/:number/games`>) {
  const jam = findJam( req.params.number )
  if (jam instanceof Response) return jam

  return Response.json({ games:getEditionGames( jam.number ) })
}

/**
 * Makes the games of the jam `:number` what the body's list says (`saveEditionGames`): listed games are saved over by their
 * slug, new ones added in the list's order, games missing from it deleted; needs `gamejams.manage`. Each author is named
 * by their Discord account: their account is created from it when they have never logged in, else synced with it. A game's
 * `thumbnailHash` (the SHA-256 of its thumbnail's file) is checked against the one last uploaded. Answers with the games' ids by
 * slug, the deleted slugs, and the slugs whose thumbnail should be uploaded (a `thumbnailHash` that differs)
 */
export async function updateGamejamGamesEndpoint({ req, account }:AuthReqCtx<`/api/v1/gamejams/:number/games`>) {
  const jam = findJam( req.params.number, { allowsCurrent:false } )
  if (jam instanceof Response) return jam

  const body = await req.json().catch( () => null )
  const parsed = gamesScheme.safeParse( body )
  if (!parsed.success) return getApiError( `BAD_REQUEST`, 400, z.prettifyError( parsed.error ) )

  const authorIds = new Map<string, number>()

  for (const { authorDiscordId } of parsed.data.games) {
    if (authorIds.has( authorDiscordId )) continue

    const author = await Account.syncWithDiscordId( authorDiscordId )
    if (author === `UNKNOWN_DISCORD_USER`) return getApiError( `UNKNOWN_AUTHOR`, 400, `No Discord user ${authorDiscordId}` )
    if (author === `DISCORD_UNAVAILABLE`) return getApiError( author, 503 )

    authorIds.set( authorDiscordId, author.id )
  }

  const games = parsed.data.games.map( ({ authorDiscordId, thumbnailHash, ...game }) => ({ ...game, authorAccountId:authorIds.get( authorDiscordId )! }) )
  const { ids, deletedSlugs } = await saveEditionGames( jam.number, games )

  const thumbnailHashes = new Map( parsed.data.games.flatMap( game => game.thumbnailHash ? [ [ game.slug, game.thumbnailHash ] as const ] : [] ) )
  const outdatedThumbnails = findOutdatedThumbnails( jam.number, thumbnailHashes )

  logInfo( { value:account.name, color:logColorInfo }, ` saved ${games.length} games of CactuJam #${jam.number}${deletedSlugs.length ? `, deleted: ${deletedSlugs.join( `, ` )}` : ``}` )

  return Response.json({ ids, deletedSlugs, outdatedThumbnails })
}

/**
 * The thumbnail of the game `:slug` of the jam `:number`. Its address changes with every new image (`thumbnailUri`), so it is
 * cached for good; the path never reaches the file system, only the game's stored file name does
 */
export async function getGameThumbnailEndpoint({ req }:ReqCtx<`/api/v1/gamejams/:number/games/:slug/thumbnail`>) {
  const jam = findJam( req.params.number )
  if (jam instanceof Response) return jam

  const file = await getGameThumbnail( jam.number, req.params.slug )
  if (!file) return getApiError( `NOT_FOUND`, 404 )

  return new Response( file, { headers:{ "Cache-Control":`public, max-age=31536000, immutable` } } )
}

/**
 * Replaces the thumbnail of the game `:slug` of the jam `:number` with the request's body: a PNG, JPEG, WebP or AVIF image, at
 * most `MAX_THUMBNAIL_BYTES`, stored compressed (`compressImage`); needs `gamejams.manage`
 */
export async function updateGameThumbnailEndpoint({ req, account }:AuthReqCtx<`/api/v1/gamejams/:number/games/:slug/thumbnail`>) {
  const jam = findJam( req.params.number, { allowsCurrent:false } )
  if (jam instanceof Response) return jam

  const { slug } = req.params
  if (!slug) return getApiError( `BAD_REQUEST`, 400 )

  const declaredBytes = Number( req.headers.get( `content-length` ) ?? 0 )
  if (declaredBytes > MAX_THUMBNAIL_BYTES) return getApiError( `THUMBNAIL_TOO_LARGE`, 413 )

  const bytes = new Uint8Array( await req.arrayBuffer() )
  if (bytes.length > MAX_THUMBNAIL_BYTES) return getApiError( `THUMBNAIL_TOO_LARGE`, 413 )

  const image = await compressImage( bytes )
  if (!image) return getApiError( `UNSUPPORTED_IMAGE`, 415 )

  const sourceHash = new Bun.CryptoHasher( `sha256` ).update( bytes ).digest( `hex` )
  const isSaved = await saveGameThumbnail( jam.number, slug, image, sourceHash )
  if (!isSaved) return getApiError( `NOT_FOUND`, 404 )

  logInfo( { value:account.name, color:logColorInfo }, ` saved the thumbnail of ${slug} of CactuJam #${jam.number}` )

  return new Response( null, { status:204 } )
}



/* *
 * Everyone's votes */


/** Everyone's votes and comments in the jam `:number`, with when they last changed them; needs `gamejams.manage` */
export async function getGamejamVotesEndpoint({ req }:AuthReqCtx<`/api/v1/gamejams/:number/votes`>) {
  const jam = findJam( req.params.number )
  if (jam instanceof Response) return jam

  return Response.json({ voters:getEditionVoters( jam.number ) })
}

/**
 * The results of the jam `:number` (`calculateResults`), the highest score first, by game and voter ids; needs
 * `gamejams.manage`. Each `?violation=<gameId>:<kind>` counts that game's rules violation as confirmed
 */
export async function getGamejamResultsEndpoint({ req }:AuthReqCtx<`/api/v1/gamejams/:number/results`>) {
  const jam = findJam( req.params.number )
  if (jam instanceof Response) return jam

  const violations = new URL( req.url ).searchParams.getAll( `violation` ).map( violation => violation.split( `:` ) )
  const parsed = violationsScheme.safeParse( violations )
  if (!parsed.success) return getApiError( `BAD_REQUEST`, 400, z.prettifyError( parsed.error ) )

  const games = getEditionGames( jam.number ).map( game => ({ id:game.id, authorId:game.author.id }) )
  const voters = getEditionVoters( jam.number ).filter( voter => Object.keys( voter.votes ).length ).map( voter => ({ id:voter.account.id, votes:voter.votes }) )
  const { countedVoters, skippedVoters, ranking, reports, overBonusLimit } = calculateResults( games, voters, parsed.data )

  return Response.json({
    formula: { levelPoints:LEVEL_POINTS, qualityWeights:QUALITY_WEIGHTS, positionSteps:POSITION_STEPS },
    violationFactors: VIOLATION_FACTORS,
    maxBonuses: MAX_BONUSES,
    countedVoterIds: countedVoters.map( voter => voter.id ),
    skippedVoterIds: skippedVoters.map( voter => voter.id ),
    overBonusLimitVoterIds: overBonusLimit.map( voter => voter.id ),
    reports: reports.map( report => ({ gameId:report.game.id, voterId:report.voter.id }) ),
    ranking: ranking.map( ({ game, votes, countedVotes, ...result }) => ({
      ...result,
      gameId: game.id,
      votes: votes.map( ({ voter, ...vote }) => ({ ...vote, voterId:voter.id }) ),
    }) ),
  })
}



/* *
 * The account's votes and comments */


export async function getMyVotesEndpoint({ req, account }:AuthReqCtx<`/api/v1/gamejams/:number/votes/@my`>) {
  const jam = findJam( req.params.number )
  if (jam instanceof Response) return jam

  return Response.json({ votes:getAccountVotes( jam.number, account.id ) })
}

export async function updateMyVotesEndpoint({ req, account }:AuthReqCtx<`/api/v1/gamejams/:number/votes/@my`>) {
  const jam = findJam( req.params.number )
  if (jam instanceof Response) return jam
  if (!isVotingOpen( jam )) return getApiError( `VOTING_ENDED`, 403 )

  const body = await req.json().catch( () => null )
  const parsed = votesScheme.safeParse( body )
  if (!parsed.success) return getApiError( `BAD_REQUEST`, 400, z.prettifyError( parsed.error ) )

  const { votes } = parsed.data

  logInfo( { value:account.name, color:logColorInfo }, ` updated their votes in CactuJam #${jam.number}:`, [ formatVotes( votes ) ] )
  saveVotes( jam.number, account.id, votes )

  return Response.json({ votes })
}

export async function getMyCommentsEndpoint({ req, account }:AuthReqCtx<`/api/v1/gamejams/:number/comments/@my`>) {
  const jam = findJam( req.params.number )
  if (jam instanceof Response) return jam

  return Response.json({ comments:getAccountComments( jam.number, account.id ) })
}

export async function updateMyCommentEndpoint({ req, account }:AuthReqCtx<`/api/v1/gamejams/:number/comments/@my`>) {
  const jam = findJam( req.params.number )
  if (jam instanceof Response) return jam
  if (!isVotingOpen( jam )) return getApiError( `VOTING_ENDED`, 403 )

  const body = await req.json().catch( () => null )
  const parsed = commentScheme.safeParse( body )
  if (!parsed.success) return getApiError( `BAD_REQUEST`, 400, z.prettifyError( parsed.error ) )

  const { gameId, comment } = parsed.data

  saveComment( jam.number, account.id, gameId, comment )
  logInfo( { value:account.name, color:logColorInfo }, ` updated comment for game ${gameId} of CactuJam #${jam.number}` )

  return Response.json({ gameId, comment })
}

/**
 * The jam a path's `:number` names: a number, or `@current` for the running one (unless `allowsCurrent` is false, for
 * writes, which name a jam explicitly). Without such a jam, the error response to send instead
 */
function findJam( number:undefined | string, { allowsCurrent = true } = {} ): Edition | Response {
  if (number === CURRENT_JAM && allowsCurrent) return getCurrentEdition() ?? getApiError( `NOT_FOUND`, 404 )

  const parsedNumber = parseId( number )
  if (parsedNumber === null) return getApiError( `BAD_REQUEST`, 400 )

  return getEdition( parsedNumber ) ?? getApiError( `NOT_FOUND`, 404 )
}

/** An id or a number from a path (`:id`, `:number`): a positive integer, or null when it is anything else */
function parseId( value:undefined | string ) {
  if (!value || !/^\d+$/.test( value )) return null

  const id = Number( value )
  if (!Number.isSafeInteger( id ) || id < 1) return null

  return id
}

function formatVotes( votes:Record<string, Record<string, string[]>> ) {
  const summary:string[] = []

  for (const [ category, tiers ] of Object.entries( votes )) {
    for (const [ tier, ids ] of Object.entries( tiers )) {
      if (ids.length > 0) {
        summary.push( `${category}.${tier}: ${getTrueColor( ids.join( `, ` ), { fg:logColorPositive } )}` )
      }
    }
  }

  return summary.length > 0 ? `\n  | ` + summary.join( `\n  | ` ) : `No votes`
}
