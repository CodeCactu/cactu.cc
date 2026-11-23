import crypto from "node:crypto"
import { serverConfig } from "@/config"
import type { APIContext } from "astro"

/**
 * Drops the cached pages tagged with any of the body's `tags` (`{ tags: string[] }`), so they show the saved data on the next
 * visit. The backend calls it after a save, with the shared secret (`Authorization: Bearer <CACTU_FRONTEND_SECRET>`)
 */
export async function POST( context:APIContext ) {
  if (!serverConfig.CACTU_FRONTEND_SECRET) {
    console.warn( `[cache] Refused to drop cached pages: CACTU_FRONTEND_SECRET is not set` )
    return Response.json( { code:`UNAUTHORIZED` }, { status:401 } )
  }

  if (!isFrontendSecret( readBearerToken( context.request ) )) {
    console.warn( `[cache] Refused to drop cached pages: the secret does not match CACTU_FRONTEND_SECRET` )
    return Response.json( { code:`UNAUTHORIZED` }, { status:401 } )
  }

  const body = await context.request.json().catch( () => null ) as null | { tags?: unknown }
  const tags = body?.tags
  if (!Array.isArray( tags ) || !tags.every( tag => typeof tag === `string` )) {
    console.warn( `[cache] Refused to drop cached pages: invalid tags ${JSON.stringify( tags )}` )
    return Response.json( { code:`INVALID_TAGS` }, { status:400 } )
  }

  await context.cache.invalidate({ tags })
  console.info( `[cache] Dropped the cached pages tagged ${tags.join( `, ` )}` )

  return new Response( null, { status:204 } )
}

function readBearerToken( request:Request ) {
  const authorization = request.headers.get( `authorization` )
  if (!authorization?.startsWith( `Bearer ` )) return null

  return authorization.slice( `Bearer `.length ).trim()
}

function isFrontendSecret( secret:null | string ) {
  const frontendSecret = serverConfig.CACTU_FRONTEND_SECRET
  if (!frontendSecret || secret === null) return false

  return crypto.timingSafeEqual( hashSecret( secret ), hashSecret( frontendSecret ) )
}

function hashSecret( secret:string ) {
  return crypto.createHash( `sha256` ).update( secret ).digest()
}
