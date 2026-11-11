import { createHash, timingSafeEqual } from "node:crypto"
import { getApiError } from "@fet/server"
import config from "@/config"
import { User } from "./user"
import { Session } from "./session"
import logAuth from "./logAuth"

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

export function withAuth( handler:(req:Bun.BunRequest, user:User) => Response | Promise<Response> ) {
  return async(req:Bun.BunRequest) => {
    const session = authReq( req )
    if (!session) return getApiError( `UNAUTHORIZED`, 401 )

    const user = User.get( session.userId )
    if (!user) return getApiError( `UNAUTHORIZED`, 401 )

    const res = await handler( req, user )

    for (const [ key, value ] of getSessionCreationHeadersInit( session )) res.headers.append( key, value )

    return res
  }
}

/**
 * Lets through only admins, passing the handler who acts: another backend or a script with the admin secret
 * (`Authorization: Bearer <CACTU_ADMIN_SECRET>`), or a logged-in user whose Discord account is listed in `CACTU_ADMIN_IDS`. A wrong secret is refused
 * outright, without falling back to the session
 */
export function withAdmin( handler:(req:Bun.BunRequest, adminName:string) => Response | Promise<Response> ) {
  const handleUser = withAuth( (req, user) => {
    const discordId = user.integrations.discord?.id
    if (!discordId || !config.CACTU_ADMIN_IDS?.includes( discordId )) return getApiError( `FORBIDDEN`, 403 )
    return handler( req, user.name )
  } )

  return async(req:Bun.BunRequest) => {
    const secret = getBearerToken( req )
    if (secret === null) return handleUser( req )
    if (!isAdminSecret( secret )) return getApiError( `UNAUTHORIZED`, 401 )

    return handler( req, `backend` )
  }
}

function getBearerToken( req:Bun.BunRequest ) {
  const authorization = req.headers.get( `authorization` )
  if (!authorization?.startsWith( `Bearer ` )) return null

  return authorization.slice( `Bearer `.length ).trim()
}

/** Compares in constant time (of the hashes, so also for secrets of another length), not to leak the secret by timing */
function isAdminSecret( secret:string ) {
  const adminSecret = config.CACTU_ADMIN_SECRET
  if (!adminSecret) return false

  return timingSafeEqual( hashSecret( secret ), hashSecret( adminSecret ) )
}

function hashSecret( secret:string ) {
  return createHash( `sha256` ).update( secret ).digest()
}
