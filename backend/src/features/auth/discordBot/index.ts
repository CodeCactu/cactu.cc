import z from "zod"
import { getApiError, type ReqCtx } from "@fet/server"
import { logColorInfo } from "@fet/loggers/logInfo"
import config from "@/config"
import { User } from "../user"
import logAuth from "../logAuth"
import { LOGIN_CALLBACK_PATH } from ".."
import { createLoginCode, redeemLoginCode } from "./loginCode"
import { countFailedAttempt, hasTooManyFailedAttempts } from "./failedAttempts"

const createLoginCodeBodyScheme = z.object({ discordId:z.string().regex( /^\d{17,20}$/ ) })

export async function createLoginCodeEndpoint({ req }:ReqCtx<`/api/auth/login-codes`>) {
  const body = createLoginCodeBodyScheme.safeParse( await req.json().catch( () => null ) )
  if (!body.success) return getApiError( `BAD_REQUEST` )

  const syncedUser = await User.syncWithDiscordId( body.data.discordId )
  if (syncedUser === `UNKNOWN_DISCORD_USER`) return getApiError( syncedUser )

  const user = syncedUser === `DISCORD_UNAVAILABLE` ? User.getByDiscordId( body.data.discordId ) : syncedUser
  if (!user) return getApiError( `DISCORD_UNAVAILABLE`, 503 )

  const { code, expiresAt } = createLoginCode( user.id )
  const loginUri = !config.CACTU_FRONTEND_ORIGIN ? null : `${config.CACTU_FRONTEND_ORIGIN}${LOGIN_CALLBACK_PATH}#method=discord-bot&code=${code.replace( `-`, `` )}`

  logAuth( `Login code created for `, { value:user.name, color:logColorInfo } )

  return Response.json( { code, expiresAt:expiresAt.getTime(), loginUri }, { status:201 } )
}

export function loginWithDiscordBotCode( context:ReqCtx, code:string ) {
  const clientAddress = context.server.requestIP( context.req )?.address ?? `unknown`
  if (hasTooManyFailedAttempts( clientAddress )) return getApiError( `TOO_MANY_ATTEMPTS`, 429 )

  const userId = redeemLoginCode( code )
  const user = userId && User.get( userId )
  if (!user) {
    countFailedAttempt( clientAddress )
    return getApiError( `INVALID_LOGIN_CODE` )
  }

  return user
}
