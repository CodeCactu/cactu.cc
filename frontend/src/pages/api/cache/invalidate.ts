import crypto from "node:crypto"
import { serverConfig } from "@/config"
import type { APIContext } from "astro"

/**
 * Drops the cached pages tagged with any of the body's `tags` (`{ tags: string[] }`), so they show the saved data on the next
 * visit. The backend calls it after a save, with the shared secret (`Authorization: Bearer <CACTU_FRONTEND_SECRET>`)
 */
export async function POST( context:APIContext ) {
  if (!isFrontendSecret( readBearerToken( context.request ) )) return Response.json( { code:`UNAUTHORIZED` }, { status:401 } )

  const body = await context.request.json().catch( () => null ) as null | { tags?: unknown }
  const tags = body?.tags
  if (!Array.isArray( tags ) || !tags.every( tag => typeof tag === `string` )) return Response.json( { code:`INVALID_TAGS` }, { status:400 } )

  await context.cache.invalidate({ tags })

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
