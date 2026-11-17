import { createHash, timingSafeEqual } from "node:crypto"
import { getApiError, type AnyReqCtx, type ContextHandler, type ReqCtx } from "@fet/server"
import config from "@/config"
import { User } from "./user"
import { Session } from "./session"
import logAuth from "./logAuth"

export type AuthFields = { user: User }

export type AdminFields = { adminName: string }

export type AuthReqCtx<Path extends string = string> = ReqCtx<Path> & AuthFields
export type AdminReqCtx<Path extends string = string> = ReqCtx<Path> & AdminFields

export const LOGIN_CALLBACK_PATH = `/auth/login/callback`

export function getSessionToken( req:Bun.BunRequest ) {
  return req.cookies.get( `sessionToken` )
}

export function authReq( req:Bun.BunRequest ) {
  const token = getSessionToken( req )
  if (!token) {
    logAuth( `Cannot extract session token from request`, [ req.cookies ] )
    return null
  }

  return Session.get( token )
}

export function getSessionCreationHeadersInit( session:Session ) {
  const expiresAt = session.expiresAt.toUTCString()

  return [
    [ `set-cookie`, `sessionToken=${session.token}; Expires=${expiresAt}; Path=/; HttpOnly` ],
    [ `set-cookie`, `sessionExpiresAt=${expiresAt}; Expires=${expiresAt}; Path=/` ],
  ] satisfies HeadersInit
}

export function getSessionDeletionHeadersInit() {
  return [
    [ `set-cookie`, `sessionToken=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly` ],
    [ `set-cookie`, `sessionExpiresAt=; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/` ],
  ] satisfies HeadersInit
}

export function withAuth<Context extends AnyReqCtx>( handler:ContextHandler<Context & AuthFields> ) {
  return async(context:Context) => {
    const session = authReq( context.req )
    if (!session) return getApiError( `UNAUTHORIZED`, 401 )

    const user = User.get( session.userId )
    if (!user) return getApiError( `UNAUTHORIZED`, 401 )

    const res = await handler({ ...context, user })

    for (const [ key, value ] of getSessionCreationHeadersInit( session )) res.headers.append( key, value )

    return res
  }
}

/**
 * Lets through only admins, passing the handler who acts: another backend or a script with the admin secret
 * (`Authorization: Bearer <CACTU_ADMIN_SECRET>`), or a logged-in user whose Discord account is listed in `CACTU_ADMIN_IDS`. A wrong secret is refused
 * outright, without falling back to the session
 */
export function withAdmin<Context extends AnyReqCtx>( handler:ContextHandler<Context & AdminFields> ) {
  const handleUser = withAuth<Context>( context => {
    const discordId = context.user.integrations.discord?.id
    if (!discordId || !config.CACTU_ADMIN_IDS?.includes( discordId )) return getApiError( `FORBIDDEN`, 403 )
    return handler({ ...context, adminName:context.user.name })
  } )

  return async(context:Context) => {
    const secret = getBearerToken( context.req )
    if (secret === null) return handleUser( context )
    if (!isMatchingSecret( secret, config.CACTU_ADMIN_SECRET )) return getApiError( `UNAUTHORIZED`, 401 )

    return handler({ ...context, adminName:`backend` })
  }
}

export function withBot<Context extends AnyReqCtx>( handler:ContextHandler<Context> ) {
  return withBearerSecret( config.CACTU_BOT_SECRET, handler )
}

export function withMinecraftServer<Context extends AnyReqCtx>( handler:ContextHandler<Context> ) {
  return withBearerSecret( config.CACTU_MINECRAFT_SECRET, handler )
}

function withBearerSecret<Context extends AnyReqCtx>( expectedSecret:undefined | string, handler:ContextHandler<Context> ) {
  return (context:Context) => {
    const secret = getBearerToken( context.req )
    if (secret === null || !isMatchingSecret( secret, expectedSecret )) return getApiError( `UNAUTHORIZED`, 401 )

    return handler( context )
  }
}

function getBearerToken( req:Bun.BunRequest ) {
  const authorization = req.headers.get( `authorization` )
  if (!authorization?.startsWith( `Bearer ` )) return null

  return authorization.slice( `Bearer `.length ).trim()
}

function isMatchingSecret( secret:string, expectedSecret:undefined | string ) {
  if (!expectedSecret) return false

  return timingSafeEqual( hashSecret( secret ), hashSecret( expectedSecret ) )
}

function hashSecret( secret:string ) {
  return createHash( `sha256` ).update( secret ).digest()
}
