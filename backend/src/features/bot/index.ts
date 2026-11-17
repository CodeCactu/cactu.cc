import log, { logColorNegative } from "@fet/loggers/log"
import config from "@/config"

/** Shorter than the Minecraft plugin's 5 s, so a slow bot ends in a retry, not a duplicate */
const BOT_TIMEOUT_MS = 3000

export async function sendToBot( path:`/${string}`, body:unknown ) {
  const botOrigin = config.CACTU_BOT_ORIGIN
  const botSecret = config.CACTU_BOT_SECRET
  if (!botOrigin || !botSecret) {
    logFailedDelivery( path, `CACTU_BOT_ORIGIN or CACTU_BOT_SECRET is not set` )
    return `NOT_CONFIGURED`
  }

  const response = await fetch( `${botOrigin}${path}`, {
    method: `POST`,
    headers: { "Content-Type":`application/json`, Authorization:`Bearer ${botSecret}` },
    body: JSON.stringify( body ),
    signal: AbortSignal.timeout( BOT_TIMEOUT_MS ),
  } ).catch( (error:Error) => error )

  if (response instanceof Error) {
    logFailedDelivery( path, response.message )
    return `UNAVAILABLE`
  }

  if (response.status >= 500) {
    logFailedDelivery( path, `status ${response.status}` )
    return `UNAVAILABLE`
  }

  if (!response.ok) {
    logFailedDelivery( path, `rejected with status ${response.status}` )
    return `REJECTED`
  }

  return `DELIVERED`
}

function logFailedDelivery( path:string, reason:string ) {
  log( { value:` BOT `, color:logColorNegative }, `The bot did not take ${path}: ${reason}` )
}
