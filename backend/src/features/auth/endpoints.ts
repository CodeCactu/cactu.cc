import z from "zod"
import { getApiError, type ReqCtx } from "@fet/server"
import { logColorInfo } from "@fet/loggers/logInfo"
import { logColorDimmed, logColorNegative, logColorPositive } from "@fet/loggers/log"
import { getSessionCreationHeadersInit, getSessionDeletionHeadersInit, getSessionToken, type AuthReqCtx } from "."
import { SESSION_LIFETIME_MS, Session } from "./session"
import { getPermissionRules } from "./permissions"
import logAuth from "./logAuth"
import { loginWithDiscord } from "./discord"
import { loginWithCactuDiscordBotCode } from "./cactuDiscordBot"
import { Account } from "./account"

const LOGIN_METHODS = {
  discord: loginWithDiscord,
  "cactu-discord-bot": loginWithCactuDiscordBotCode,
} satisfies Record<string, (context:ReqCtx, code:string) => Account | Response | Promise<Account | Response>>

type LoginMethod = keyof typeof LOGIN_METHODS

const createSessionBodyScheme = z.object({
  method: z.enum( Object.keys( LOGIN_METHODS ) as [LoginMethod, ...LoginMethod[]] ).default( `discord` ),
  code: z.string().min( 1 ),
})

export async function createSessionEndpoint( context:ReqCtx<`/api/v1/auth/sessions`> ) {
  const body = createSessionBodyScheme.safeParse( await context.req.json().catch( () => null ) )
  if (!body.success) return getApiError( `MISSING_CODE` )

  const account = await LOGIN_METHODS[ body.data.method ]( context, body.data.code )
  if (account instanceof Response) return account

  await account.syncDiscordRoles()

  const session = Session.create( account.id )

  logAuth(
    { value:`+ `, color:logColorPositive },
    `Logged in (`,
    { value:`#${account.id}`, color:logColorDimmed },
    ` | `,
    { value:account.name, color:logColorInfo },
    ` | ${body.data.method})`,
  )

  return Response.json( createSessionView( session.expiresAt, account ), {
    status: 201,
    headers: new Headers( getSessionCreationHeadersInit( session ) ),
  } )
}

export function getSessionEndpoint({ account }:AuthReqCtx<`/api/v1/auth/sessions/@my`>) {
  return Response.json( createSessionView( new Date( Date.now() + SESSION_LIFETIME_MS ), account ) )
}

/** Ends the request's session only; the account's other sessions (other devices) stay */
export function deleteSessionEndpoint({ req }:ReqCtx<`/api/v1/auth/sessions/@my`>) {
  const token = getSessionToken( req )
  const session = token && Session.get( token )
  const account = session && Account.get( session.accountId )

  if (token) Session.delete( token )
  if (account) logAuth( { value:`- `, color:logColorNegative }, `Logged out (`, { value:account.name, color:logColorInfo }, `)` )

  const res = new Response( null, { status:204 } )
  for (const [ key, value ] of getSessionDeletionHeadersInit()) res.headers.append( key, value )

  return res
}

/** Every permission, with the permissions it includes directly: what switching one on brings along */
export function getPermissionsEndpoint() {
  return Response.json({ permissions:getPermissionRules() })
}

/** An account's avatar (WebP or AVIF). Its address changes with every new avatar (`avatarUri`), so it is cached for good */
export async function getAccountAvatarEndpoint({ req }:ReqCtx<`/api/v1/accounts/:id/avatar`>) {
  const id = Number( req.params.id )
  if (!Number.isSafeInteger( id ) || id < 1) return getApiError( `NOT_FOUND`, 404 )

  const file = await Account.getAvatar( id )
  if (!file) return getApiError( `NOT_FOUND`, 404 )

  return new Response( file, { headers:{ "Cache-Control":`public, max-age=31536000, immutable` } } )
}

function createSessionView( expiresAt:Date, account:Account ) {
  return {
    expiresAt: expiresAt.getTime(),
    user: account.publicData,
    permissions: [ ...account.access.grants ],
  }
}
