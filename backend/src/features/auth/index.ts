import { getApiError, type AnyReqCtx, type ContextHandler, type ReqCtx } from "@fet/server"
import { Session } from "./session"
import { isRegisteredPermission, type Permission } from "./permissions"
import logAuth from "./logAuth"
import { findApiKeyAccountId } from "./apiKeys"
import { Account } from "./account"

export type AuthFields = {
  account: Account
}

export type AuthReqCtx<Path extends string = string> = ReqCtx<Path> & AuthFields

type AuthHandler<Context extends AnyReqCtx> = ContextHandler<Context & AuthFields>

type AuthMiddleware<Context extends AnyReqCtx> = (context:Context) => Promise<Response>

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

/**
 * Lets through authenticated accounts: a service by its API key (`Authorization: Bearer <key>`), a person by their session
 * cookie. With a permission, only accounts whose roles grant it. A missing or wrong credential is 401, a missing permission
 * 403
 */
export function withAuth<Context extends AnyReqCtx>( handler:AuthHandler<Context> ):AuthMiddleware<Context>
export function withAuth<Context extends AnyReqCtx>( permission:Permission, handler:AuthHandler<Context> ):AuthMiddleware<Context>
export function withAuth<Context extends AnyReqCtx>( ...args:[ AuthHandler<Context> ] | [ Permission, AuthHandler<Context> ] ) {
  const [ permission, handler ] = args.length === 1 ? [ null, args[ 0 ] ] : args
  if (permission && !isRegisteredPermission( permission )) throw new Error( `The permission ${permission} is not registered (is its feature's permissions.ts imported?)` )

  return async(context:Context) => {
    const apiKey = getBearerToken( context.req )
    const session = apiKey === null ? authReq( context.req ) : null
    const accountId = apiKey === null ? session?.accountId : findApiKeyAccountId( apiKey )

    const account = accountId && Account.get( accountId )
    if (!account) return getApiError( `UNAUTHORIZED`, 401 )

    if (permission && !account.access.can( permission )) return getApiError( `FORBIDDEN`, 403 )

    const res = await handler({ ...context, account })
    if (!session) return res

    for (const [ key, value ] of getSessionCreationHeadersInit( session )) res.headers.append( key, value )

    return res
  }
}

function getBearerToken( req:Bun.BunRequest ) {
  const authorization = req.headers.get( `authorization` )
  if (!authorization?.startsWith( `Bearer ` )) return null

  return authorization.slice( `Bearer `.length ).trim()
}
