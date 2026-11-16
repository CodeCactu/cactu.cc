import fetchDiscord from "./fetchDiscord"

export type DiscordUserAvatarDecoration = {
  asset: string
  expires_at: number
  sku_id: string
}

export type DiscordUser = {
  id: string
  username: string
  global_name: null | string
  discriminator: string
  avatar: null | string
  avatar_decoration_data: null | DiscordUserAvatarDecoration
  accent_color: number | null | string
  banner: null | string
  banner_color: null | string
  clan: null | unknown
  collectibles: null | unknown
  display_name_styles: null | unknown
  flags: number
  public_flags: number
  primary_guild: null | string
}

type RateLimitRes = { message: string, retry_after: number, global: boolean }

const ERROR_CODES = { general:0, unknownUser:10013, invalidFormBody:50035 } as const
type ErrorRes = { code: typeof ERROR_CODES[ keyof typeof ERROR_CODES ], message: string }

export default async function loadDiscordUser( userId:string ) {
  const res = await fetchDiscord<DiscordUser | ErrorRes | RateLimitRes>( `/users/${userId}` )
  if (`code` in res && res.code === ERROR_CODES.unknownUser) return null
  if (!(`id` in res)) throw new Error( `Discord answered: ${res.message}` )

  return res
}
