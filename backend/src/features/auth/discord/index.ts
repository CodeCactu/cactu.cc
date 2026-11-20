import { getApiError, type ReqCtx } from "@fet/server"
import loadDiscordUserOAuth from "@fet/discord/loadDiscordUserOAuth"
import config from "@/config"
import logAuth from "../logAuth"
import { Account } from "../account"
import { LOGIN_CALLBACK_PATH } from ".."

export async function loginWithDiscord( { req }:ReqCtx, code:string ) {
  const discordUser = await authorizeByDiscord( `${req.headers.get( `origin` )}${LOGIN_CALLBACK_PATH}`, code )
  if (discordUser instanceof Response) return discordUser

  return Account.syncWithDiscord( discordUser )
}

export async function authorizeByDiscord( redirectUri:string, code:string ) {
  const discordUser = await loadDiscordUserOAuth( config.CACTU_CLIENT_ID, config.CACTU_CLIENT_SECRET, code, redirectUri )

  if (`code` in discordUser) {
    logAuth( `Cannot log in`, [ { discordResponse:discordUser } ] )
    if (discordUser.code === 0) return getApiError( `OBSOLETE_CODE` )
    return getApiError( `UNKNOWN_FAILURE` )
  }

  return discordUser
}
