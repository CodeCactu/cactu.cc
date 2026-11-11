import z from "zod"
import { getTrueColor } from "@lib/logger"
import { compressImage } from "@lib/images"
import { getApiError } from "@fet/server"
import logInfo, { logColorInfo } from "@fet/loggers/logInfo"
import { logColorPositive } from "@fet/loggers/log"
import loadDiscordUser from "@fet/discord/loadDiscordUser"
import { User } from "@fet/auth/user"
import { getUserVotes, saveVotes } from "./votes"
import { GAME_LINK_KINDS, GAME_SLUG_PATTERN, getEditionGames, getGameThumbnail, saveEditionGames, saveGameThumbnail, type GameId } from "./games"
import { getAllEditions, getCurrentEdition, getEdition, isVotingOpen, saveEdition, type Edition } from "./edition"
import { getUserComments, saveComment } from "./comments"
import { categories } from "./categories"

const DISCORD_UNKNOWN_USER = 10013

const MAX_THUMBNAIL_BYTES = 2 * 1024 * 1024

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
}).refine( edition => edition.startsAt < edition.endsAt )

const gameLinkScheme = z.object({ kind:z.enum( GAME_LINK_KINDS ), uri:z.url({ protocol:/^https$/ }) })
const gamesScheme = z.object({
  games: z.array( z.object({
    slug: z.string().regex( GAME_SLUG_PATTERN ),
    authorDiscordId: z.string().regex( /^\d+$/ ),
    name: z.string().trim().min( 1 ),
    description: z.string().trim().min( 1 ).nullable().default( null ),
    links: z.tuple( [ gameLinkScheme ], gameLinkScheme ),
  }) ).refine( games => new Set( games.map( game => game.slug ) ).size === games.length ),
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

const commentScheme = z.object({
  gameId: gameIdScheme,
  comment: z.string(),
})

/* Jams */

export async function getGamejamsEndpoint() {
  return Response.json({ gamejams:getAllEditions() })
}

/** The jam `:number`; `@current` is the running one, null before the first (not an error: the site shows "none yet") */
export async function getGamejamEndpoint( req:Bun.BunRequest<`/api/gamejams/:number`> ) {
  if (req.params.number === CURRENT_JAM) return Response.json({ gamejam:getCurrentEdition() })

  const jam = findJam( req.params.number )
  if (jam instanceof Response) return jam

  return Response.json({ gamejam:jam })
}

/** Creates or replaces the jam `:number` (a number, not `@current`); only admins may (`withAdmin`) */
export async function updateGamejamEndpoint( req:Bun.BunRequest, adminName:string ) {
  const number = parseId( req.params.number )
  if (number === null) return getApiError( `BAD_REQUEST`, 400 )

  const body = await req.json().catch( () => null )
  const parsed = editionScheme.safeParse( body )
  if (!parsed.success) return getApiError( `BAD_REQUEST`, 400 )

  const gamejam = { number, ...parsed.data }

  saveEdition( gamejam )
  logInfo( `Admin `, { value:adminName, color:logColorInfo }, ` saved CactuJam #${number}` )

  return Response.json({ gamejam })
}

export async function getGamejamCategoriesEndpoint( req:Bun.BunRequest<`/api/gamejams/:number/categories`> ) {
  const jam = findJam( req.params.number )
  if (jam instanceof Response) return jam

  return Response.json({ categories })
}

/* Games */

/** The games of the jam `:number`, in the order they were added */
export async function getGamejamGamesEndpoint( req:Bun.BunRequest<`/api/gamejams/:number/games`> ) {
  const jam = findJam( req.params.number )
  if (jam instanceof Response) return jam

  return Response.json({ games:getEditionGames( jam.number ) })
}

/**
 * Makes the games of the jam `:number` what the body's list says (`saveEditionGames`): listed games are saved over by their
 * slug, new ones added in the list's order, games missing from it deleted; only admins may (`withAdmin`). Each author is named
 * by their Discord account: their user is created from it when they have never logged in, else synced with it. Answers with
 * the games' ids by slug, and the deleted slugs
 */
export async function updateGamejamGamesEndpoint( req:Bun.BunRequest, adminName:string ) {
  const jam = findJam( req.params.number, { allowsCurrent:false } )
  if (jam instanceof Response) return jam

  const body = await req.json().catch( () => null )
  const parsed = gamesScheme.safeParse( body )
  if (!parsed.success) return getApiError( `BAD_REQUEST`, 400 )

  const authorIds = new Map<string, number>()

  for (const { authorDiscordId } of parsed.data.games) {
    if (authorIds.has( authorDiscordId )) continue

    // Discord answers an unknown user with its code 10013; anything else without a user (a rate limit, an outage) is not the
    // list's fault, and the list can be sent again shortly
    const discordUser = await loadDiscordUser( authorDiscordId ).catch( () => null )
    if ((discordUser as null | { code?: number })?.code === DISCORD_UNKNOWN_USER) return getApiError( `UNKNOWN_AUTHOR`, 400 )
    if (!discordUser?.id) return getApiError( `DISCORD_UNAVAILABLE`, 503 )

    const author = await User.syncWithDiscord({ id:discordUser.id, name:discordUser.global_name ?? discordUser.username, avatarHash:discordUser.avatar })
    authorIds.set( authorDiscordId, author.id )
  }

  const games = parsed.data.games.map( ({ authorDiscordId, ...game }) => ({ ...game, authorUserId:authorIds.get( authorDiscordId )! }) )
  const { ids, deletedSlugs } = await saveEditionGames( jam.number, games )

  logInfo( `Admin `, { value:adminName, color:logColorInfo }, ` saved ${games.length} games of CactuJam #${jam.number}${deletedSlugs.length ? `, deleted: ${deletedSlugs.join( `, ` )}` : ``}` )

  return Response.json({ ids, deletedSlugs })
}

/**
 * The thumbnail of the game `:slug` of the jam `:number`. Its address changes with every new image (`thumbnailUri`), so it is
 * cached for good; the path never reaches the file system, only the game's stored file name does
 */
export async function getGameThumbnailEndpoint( req:Bun.BunRequest<`/api/gamejams/:number/games/:slug/thumbnail`> ) {
  const jam = findJam( req.params.number )
  if (jam instanceof Response) return jam

  const file = await getGameThumbnail( jam.number, req.params.slug )
  if (!file) return getApiError( `NOT_FOUND`, 404 )

  return new Response( file, { headers:{ "Cache-Control":`public, max-age=31536000, immutable` } } )
}

/**
 * Replaces the thumbnail of the game `:slug` of the jam `:number` with the request's body: a PNG, JPEG, WebP or AVIF image, at
 * most `MAX_THUMBNAIL_BYTES`, stored compressed (`compressImage`); only admins may (`withAdmin`)
 */
export async function updateGameThumbnailEndpoint( req:Bun.BunRequest, adminName:string ) {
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

  const isSaved = await saveGameThumbnail( jam.number, slug, image )
  if (!isSaved) return getApiError( `NOT_FOUND`, 404 )

  logInfo( `Admin `, { value:adminName, color:logColorInfo }, ` saved the thumbnail of ${slug} of CactuJam #${jam.number}` )

  return new Response( null, { status:204 } )
}

/* The user's votes and comments */

export async function getMyVotesEndpoint( req:Bun.BunRequest, user:User ) {
  const jam = findJam( req.params.number )
  if (jam instanceof Response) return jam

  return Response.json({ votes:getUserVotes( jam.number, user.id ) })
}

export async function updateMyVotesEndpoint( req:Bun.BunRequest, user:User ) {
  const jam = findJam( req.params.number )
  if (jam instanceof Response) return jam
  if (!isVotingOpen( jam )) return getApiError( `VOTING_ENDED`, 403 )

  const body = await req.json().catch( () => null )
  const parsed = votesScheme.safeParse( body )
  if (!parsed.success) return getApiError( `BAD_REQUEST`, 400 )

  const { votes } = parsed.data

  logInfo( `User `, { value:user.name, color:logColorInfo }, ` updated their votes in CactuJam #${jam.number}:`, [ formatVotes( votes ) ] )
  saveVotes( jam.number, user.id, votes )

  return Response.json({ votes })
}

export async function getMyCommentsEndpoint( req:Bun.BunRequest, user:User ) {
  const jam = findJam( req.params.number )
  if (jam instanceof Response) return jam

  return Response.json({ comments:getUserComments( jam.number, user.id ) })
}

export async function updateMyCommentEndpoint( req:Bun.BunRequest, user:User ) {
  const jam = findJam( req.params.number )
  if (jam instanceof Response) return jam
  if (!isVotingOpen( jam )) return getApiError( `VOTING_ENDED`, 403 )

  const body = await req.json().catch( () => null )
  const parsed = commentScheme.safeParse( body )
  if (!parsed.success) return getApiError( `BAD_REQUEST`, 400 )

  const { gameId, comment } = parsed.data

  saveComment( jam.number, user.id, gameId, comment )
  logInfo( `User `, { value:user.name, color:logColorInfo }, ` updated comment for game ${gameId} of CactuJam #${jam.number}` )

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
