import z from "zod"
import { getApiError, type ReqCtx } from "@fet/server"
import { logColorInfo } from "@fet/loggers/logInfo"
import config from "@/config"
import logAuth from "../logAuth"
import { Account } from "../account"
import { LOGIN_CALLBACK_PATH } from ".."
import { createLoginCode, redeemLoginCode } from "./loginCode"
import { countFailedAttempt, hasTooManyFailedAttempts } from "./failedAttempts"
import "./permissions"

const createLoginCodeBodyScheme = z.object({ discordId:z.string().regex( /^\d{17,20}$/ ) })

export async function createLoginCodeEndpoint({ req }:ReqCtx<`/api/v1/auth/login-codes`>) {
  const body = createLoginCodeBodyScheme.safeParse( await req.json().catch( () => null ) )
  if (!body.success) return getApiError( `BAD_REQUEST`, 400, z.prettifyError( body.error ) )

  const syncedAccount = await Account.syncWithDiscordId( body.data.discordId )
  if (syncedAccount === `UNKNOWN_DISCORD_USER`) return getApiError( syncedAccount )

  const account = syncedAccount === `DISCORD_UNAVAILABLE` ? Account.getByLogin( `discord`, body.data.discordId ) : syncedAccount
  if (!account) return getApiError( `DISCORD_UNAVAILABLE`, 503 )

  const { code, expiresAt } = createLoginCode( account.id )
  const loginUri = !config.CACTU_FRONTEND_ORIGIN ? null : `${config.CACTU_FRONTEND_ORIGIN}${LOGIN_CALLBACK_PATH}#method=cactu-discord-bot&code=${code.replace( `-`, `` )}`

  logAuth( `Login code created for `, { value:account.name, color:logColorInfo } )

  return Response.json( { code, expiresAt:expiresAt.getTime(), loginUri }, { status:201 } )
}

export function loginWithCactuDiscordBotCode( context:ReqCtx, code:string ) {
  const clientAddress = context.server.requestIP( context.req )?.address ?? `unknown`
  if (hasTooManyFailedAttempts( clientAddress )) return getApiError( `TOO_MANY_ATTEMPTS`, 429 )

  const accountId = redeemLoginCode( code )
  const account = accountId && Account.get( accountId )
  if (!account) {
    countFailedAttempt( clientAddress )
    return getApiError( `INVALID_LOGIN_CODE` )
  }

  return account
}
