import { promises as fs } from "node:fs"
import z from "zod"
import { getTrueColor } from "@lib/logger"
import { getApiError } from "@fet/server"
import logInfo, { logColorInfo } from "@fet/loggers/logInfo"
import { logColorPositive } from "@fet/loggers/log"
import { User } from "@fet/auth/user"
import { getUserVotes, saveVotes } from "./votes"
import { getCurrentEdition, isVotingOpen, saveEdition } from "./edition"
import { getUserComments, saveComment } from "./comments"
import { categories } from "./categories"
import { Game } from "./Game"

export async function getGamesEndpoint() {
  return Response.json({ games:await Game.getGames() })
}

export async function getGamesCategoriesEndpoint() {
  return Response.json({ categories })
}

export async function getCurrentEditionEndpoint() {
  return Response.json({ edition:getCurrentEdition() })
}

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

/** Creates or replaces the edition `:number`; only admins may (`withAdmin`) */
export async function updateEditionEndpoint( req:Bun.BunRequest, adminName:string ) {
  const number = Number( req.params.number )
  if (!Number.isInteger( number ) || number < 1) return getApiError( `BAD_REQUEST`, 400 )

  const body = await req.json().catch( () => null )
  const parsed = editionScheme.safeParse( body )
  if (!parsed.success) return getApiError( `BAD_REQUEST`, 400 )

  const edition = { number, ...parsed.data }

  saveEdition( edition )
  logInfo( `Admin `, { value:adminName, color:logColorInfo }, ` saved CactuJam edition #${number}` )

  return Response.json({ edition })
}

export async function getMyGamesVotesEndpoint( _:Bun.BunRequest, user:User ) {
  return Response.json({ votes:getUserVotes( user.id ) })
}

const updateScheme = z.object({
  votes: z.record(
    z.string().min( 1 ),
    z.record(
      z.string().regex( /^\d*/ ),
      z.array( z.string() ),
    ),
  ),
})

export async function updateMyGamesVotesEndpoint( req:Bun.BunRequest, user:User ) {
  if (isVotingOver()) return Response.json( { code:`VOTING_ENDED` }, { status:403 } )

  const body = await req.json()
  const parsedVotes = updateScheme.safeParse( body )
  if (!parsedVotes.success) return Response.json( { code:`BAD_REQUEST` }, { status:400 } )

  const votes = parsedVotes.data.votes

  logInfo( `User `, { value:user.name, color:logColorInfo }, ` updated their votes:`, [ formatVotes( votes ) ] )
  saveVotes( user.id, votes )

  return Response.json({ votes })
}

export async function getMyGamesCommentsEndpoint( _:Bun.BunRequest, user:User ) {
  return Response.json({ comments:getUserComments( user.id ) })
}

const updateCommentScheme = z.object({
  gameId: z.string().min( 1 ),
  comment: z.string(),
})

export async function updateMyGameCommentEndpoint( req:Bun.BunRequest, user:User ) {
  if (isVotingOver()) return Response.json( { code:`VOTING_ENDED` }, { status:403 } )

  const body = await req.json()
  const parsed = updateCommentScheme.safeParse( body )
  if (!parsed.success) return Response.json( { code:`BAD_REQUEST` }, { status:400 } )

  const { gameId, comment } = parsed.data

  saveComment( user.id, gameId, comment )
  logInfo( `User `, { value:user.name, color:logColorInfo }, ` updated comment for game ${gameId}` )

  return Response.json({ gameId, comment })
}

export async function getUploadedResource( req:Bun.BunRequest<`/uploads/games/:gameId/:filename`> ) {
  const gamesPath = `./uploads/games`
  const uploadsDir = await fs.readdir( gamesPath ).catch( () => null )
  if (!uploadsDir) throw new Error( `Games uploads directory not found` )

  const gameDirName = uploadsDir.find( d => d.startsWith( req.params.gameId ) )
  if (!gameDirName) return Response.json( { code:`NOT_FOUND` }, { status:404 } )

  const file = Bun.file( `${gamesPath}/${gameDirName}/${req.params.filename}` )
  if (!file) return Response.json( { code:`NOT_FOUND` }, { status:404 } )

  return new Response( file )
}

/** Votes and comments are taken only while the running edition's voting is open */
function isVotingOver() {
  return !isVotingOpen()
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
