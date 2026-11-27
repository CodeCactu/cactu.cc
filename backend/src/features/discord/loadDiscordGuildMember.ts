import fetchDiscord from "./fetchDiscord"
import type { DiscordUser } from "./loadDiscordUser"

export type DiscordGuildMember = {
  user: DiscordUser
  nick: null | string
  avatar: null | string
  /** Role IDs, without the server's `@everyone` */
  roles: string[]
  joined_at: string
}

type RateLimitRes = { message: string, retry_after: number, global: boolean }
type ErrorRes = { code: number, message: string }

/** Unknown Member, Unknown User */
const NOT_A_MEMBER_ERROR_CODES = [ 10007, 10013 ]

/** A member of a Discord server, null when the user isn't one; throws on anything else (rate limit, outage, unknown server) */
export default async function loadDiscordGuildMember( guildId:string, userId:string ) {
  const res = await fetchDiscord<DiscordGuildMember | ErrorRes | RateLimitRes>( `/guilds/${guildId}/members/${userId}` )
  if (`code` in res && NOT_A_MEMBER_ERROR_CODES.includes( res.code )) return null
  if (!(`roles` in res)) throw new Error( `Discord answered: ${res.message}` )

  return res
}
