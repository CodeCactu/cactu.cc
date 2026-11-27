import z from "zod"
import { getApiError, type ReqCtx } from "@fet/server"
import { logColorInfo } from "@fet/loggers/logInfo"
import { logColorNegative } from "@fet/loggers/log"
import { sendToBot } from "@fet/bot"
import config from "@/config"
import logMinecraft from "./logMinecraft"
import { MINECRAFT_EVENT_TYPES, minecraftEventEnvelopeScheme, minecraftEventScheme } from "./events"
import "./permissions"

/** The plugin retries for about 6 s, so a few minutes covers every duplicate */
const DELIVERED_EVENT_MEMORY_MS = 10 * 60 * 1000

const deliveredEventTimes = new Map<string, number>()

export async function createMinecraftEventEndpoint({ req }:ReqCtx<`/api/v1/minecraft/events`>) {
  const body:unknown = await req.json().catch( () => null )
  const envelope = minecraftEventEnvelopeScheme.safeParse( body )
  if (!envelope.success) return getApiError( `BAD_REQUEST`, 400, z.prettifyError( envelope.error ) )

  const { id, type } = envelope.data
  if (!MINECRAFT_EVENT_TYPES.has( type )) return new Response( null, { status:204 } )
  if (deliveredEventTimes.has( id )) return new Response( null, { status:204 } )

  const event = minecraftEventScheme.safeParse( body )
  if (!event.success) return getApiError( `BAD_REQUEST`, 400, z.prettifyError( event.error ) )

  logMinecraft( `Received ${type} of `, { value:event.data.player.name, color:logColorInfo } )

  const namespaceId = config.CACTU_DISCORD_GUILD_ID
  const delivery = !namespaceId ? `NOT_CONFIGURED` : await sendToBot( `/api/${namespaceId}/minecraft/events`, event.data )
  if (delivery !== `DELIVERED`) {
    const outcome = delivery === `UNAVAILABLE` ? `the plugin will retry` : `dropped`
    logMinecraft( { value:`Bot failed`, color:logColorNegative }, ` on ${type} of `, { value:event.data.player.name, color:logColorInfo }, ` (${delivery}), ${outcome}` )
  }

  // A 5xx makes the plugin retry.
  if (delivery === `UNAVAILABLE`) return getApiError( `BOT_UNAVAILABLE`, 502 )

  const now = Date.now()
  for (const [ deliveredId, deliveredAt ] of deliveredEventTimes) {
    if (now - deliveredAt < DELIVERED_EVENT_MEMORY_MS) break
    deliveredEventTimes.delete( deliveredId )
  }

  deliveredEventTimes.set( id, now )

  return new Response( null, { status:204 } )
}
