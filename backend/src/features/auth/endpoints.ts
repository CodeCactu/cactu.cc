import z from "zod"
import { getApiError, type ReqCtx } from "@fet/server"
import { logColorInfo } from "@fet/loggers/logInfo"
import { logColorDimmed, logColorNegative, logColorPositive } from "@fet/loggers/log"
import { authReq, getSessionCreationHeadersInit, getSessionDeletionHeadersInit, type AuthReqCtx } from "."
import { User } from "./user"
import { Session } from "./session"
import logAuth from "./logAuth"
import { loginWithDiscordBotCode } from "./discordBot"
import { loginWithDiscord } from "./discord"

const LOGIN_METHODS = {
  discord: loginWithDiscord,
  "discord-bot": loginWithDiscordBotCode,
} satisfies Record<string, (context:ReqCtx, code:string) => User | Response | Promise<User | Response>>

type LoginMethod = keyof typeof LOGIN_METHODS

const createSessionBodyScheme = z.object({
  method: z.enum( Object.keys( LOGIN_METHODS ) as [LoginMethod, ...LoginMethod[]] ).default( `discord` ),
  code: z.string().min( 1 ),
})

export async function createUserSessionEndpoint( context:ReqCtx<`/api/auth/sessions`> ) {
  const body = createSessionBodyScheme.safeParse( await context.req.json().catch( () => null ) )
  if (!body.success) return getApiError( `MISSING_CODE` )

  const user = await LOGIN_METHODS[ body.data.method ]( context, body.data.code )
  if (user instanceof Response) return user

  const session = await Session.create( user.id )

  logAuth(
    { value:`+ `, color:logColorPositive },
    `User logged in (`,
    { value:`#${user.id}`, color:logColorDimmed },
    ` | `,
    { value:user.name, color:logColorInfo },
    ` | ${body.data.method})`,
  )

  return Response.json( getUserSession( user ), {
    status: 201,
    headers: new Headers( getSessionCreationHeadersInit( session ) ),
  } )
}

export function getUserSessionEndpoint({ user }:AuthReqCtx<`/api/auth/sessions/@my`>) {
  return Response.json( getUserSession( user ) )
}

export function deleteUserSessionEndpoint({ req }:ReqCtx<`/api/auth/sessions/@my`>) {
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
export async function getUserAvatarEndpoint({ req }:ReqCtx<`/api/users/:id/avatar`>) {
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
