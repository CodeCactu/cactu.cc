import { getApiError } from "@fet/server"
import { logColorInfo } from "@fet/loggers/logInfo"
import { logColorNegative } from "@fet/loggers/log"
import { authReq, getSessionDeletionHeadersInit } from "."
import { User } from "./user"
import { Session } from "./session"
import logAuth from "./logAuth"
import createSessionWithDiscordEndpoint from "./discord"

export function createUserSessionEndpoint( req:Bun.BunRequest ) {
  return createSessionWithDiscordEndpoint( req )
}

export function getUserSessionEndpoint( _req:Bun.BunRequest, user:User ) {
  return Response.json( getUserSession( user ) )
}

export function deleteUserSessionEndpoint( req:Bun.BunRequest ) {
  const session = authReq( req )
  if (!session) return Response.json( `` )

  const user = User.get( session.userId )
  if (!user) return Response.json( `Error` )

  logAuth( { value:`- `, color:logColorNegative }, `User logged out (`, { value:user.name, color:logColorInfo }, `)` )
  Session.deleteByUser( session.userId )

  const res = Response.json( `` )
  for (const [ key, value ] of getSessionDeletionHeadersInit()) res.headers.append( key, value )
  return res
}



/** A user's avatar (WebP or AVIF). Its address changes with every new avatar (`avatarUri`), so it is cached for good */
export async function getUserAvatarEndpoint( req:Bun.BunRequest<`/api/users/:id/avatar`> ) {
  const id = Number( req.params.id )
  if (!Number.isSafeInteger( id ) || id < 1) return getApiError( `NOT_FOUND`, 404 )

  const file = await User.getAvatar( id )
  if (!file) return getApiError( `NOT_FOUND`, 404 )

  return new Response( file, { headers:{ "Cache-Control":`public, max-age=31536000, immutable` } } )
}



// Helpers



export function getUserSession( user:User ) {
  return {
    expiresAt: Date.now() + Session.expirationTimeMilis,
    user: user.publicData,
  }
}
