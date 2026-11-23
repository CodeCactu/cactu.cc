import log, { logColorNegative, logColorPositive } from "@fet/loggers/log"
import config from "@/config"
import type { AnyReqCtx, ContextHandler } from "@fet/server"

/**
 * After a successful save, tells the frontend to drop its cached pages tagged with any of `tags`, so they show the change on
 * the next visit. A frontend that cannot be told is only logged: the save stands, and its pages refresh when their cache expires
 */
export function withFrontendCacheInvalidation<Context extends AnyReqCtx>( tags:string[], handler:ContextHandler<Context> ) {
  return async(context:Context) => {
    const res = await handler( context )
    if (!res.ok) return res

    return invalidateFrontendCache( tags ).then( () => res )
  }
}

async function invalidateFrontendCache( tags:string[] ) {
  const frontendOrigin = config.CACTU_FRONTEND_INTERNAL_ORIGIN ?? config.CACTU_FRONTEND_ORIGIN
  const frontendSecret = config.CACTU_FRONTEND_SECRET
  if (!frontendOrigin || !frontendSecret) return logFailedInvalidation( tags, `CACTU_FRONTEND_ORIGIN or CACTU_FRONTEND_SECRET is not set` )

  const response = await fetch( `${frontendOrigin}/api/cache/invalidate`, {
    method: `POST`,
    headers: { "Content-Type":`application/json`, Authorization:`Bearer ${frontendSecret}` },
    body: JSON.stringify({ tags }),
    signal: AbortSignal.timeout( 5000 ),
  } ).catch( (error:Error) => error )
  if (response instanceof Error) return logFailedInvalidation( tags, response.message )
  if (!response.ok) return logFailedInvalidation( tags, `status ${response.status}` )

  log( { value:` CACHE `, color:logColorPositive }, `The frontend dropped its cached pages (${tags.join( `, ` )})` )
}

function logFailedInvalidation( tags:string[], reason:string ) {
  log( { value:` CACHE `, color:logColorNegative }, `The frontend did not drop its cached pages (${tags.join( `, ` )}): ${reason}` )
}
