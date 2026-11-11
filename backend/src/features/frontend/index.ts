import log, { logColorNegative } from "@fet/loggers/log"
import config from "@/config"

/**
 * After a successful save, tells the frontend to drop its cached pages tagged with any of `tags`, so they show the change on
 * the next visit. A frontend that cannot be told is only logged: the save stands, and its pages refresh when their cache expires
 */
export function withFrontendCacheInvalidation<TArgs extends unknown[]>( tags:string[], handler:(...args:TArgs) => Response | Promise<Response> ) {
  return async(...args:TArgs) => {
    const res = await handler( ...args )
    if (!res.ok) return res

    return invalidateFrontendCache( tags ).then( () => res )
  }
}

async function invalidateFrontendCache( tags:string[] ) {
  const frontendOrigin = config.CACTU_FRONTEND_ORIGIN
  const adminSecret = config.CACTU_ADMIN_SECRET
  if (!frontendOrigin || !adminSecret) return

  const response = await fetch( `${frontendOrigin}/api/cache/invalidate`, {
    method: `POST`,
    headers: { "Content-Type":`application/json`, Authorization:`Bearer ${adminSecret}` },
    body: JSON.stringify({ tags }),
    signal: AbortSignal.timeout( 5000 ),
  } ).catch( (error:Error) => error )
  if (response instanceof Error) return logFailedInvalidation( tags, response.message )
  if (!response.ok) return logFailedInvalidation( tags, `status ${response.status}` )
}

function logFailedInvalidation( tags:string[], reason:string ) {
  log( { value:` CACHE `, color:logColorNegative }, `The frontend did not drop its cached pages (${tags.join( `, ` )}): ${reason}` )
}
