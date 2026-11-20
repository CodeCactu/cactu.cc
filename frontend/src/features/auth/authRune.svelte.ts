import { isCactuPermissionGranted, type CactuPermission } from "@fet/backends/cactu"
import { clientConfig } from "@/config.client"
import Session, { type LoginFailure, type LoginMethod, type SessionData } from "./Session"

const DISCORD_AUTHORIZE_URL = `https://discord.com/oauth2/authorize`

/** Where the user was when they went to log in: the callback page takes them back there */
const RETURN_KEY = `cactu.loginReturn`

/** How long to wait before asking an unreachable backend about the session again, in ms */
const RETRY_MS = 15_000

export const LOGIN_DIALOG_ID = `login-dialog`
export const LOGIN_CALLBACK_PATH = `/auth/login/callback`

let currentSession = $state<undefined | null | SessionData>( undefined )
let pendingSession:undefined | null | Promise<undefined | null | SessionData> = undefined
let isUnreachable = $state( false )
let loginAttempt = $state<undefined | Promise<null | LoginFailure> | LoginFailure>( undefined )

export const auth = {
  get session() {
    return currentSession
  },

  /**
   * The backend couldn't be reached to check the session: the user may be logged in, so the session stays unknown
   * (`session` undefined, not null); it is asked again every RETRY_MS until the backend answers
   */
  get isUnreachable() {
    return isUnreachable
  },

  get loginAttempt() {
    return loginAttempt
  },

  can( permission:CactuPermission ) {
    return !!currentSession && isCactuPermissionGranted( currentSession.permissions, permission )
  },

  async loadSession() {
    if (pendingSession !== undefined) return pendingSession

    const check = Session.get()?.then( data => {
      // A login or logout came first
      if (pendingSession !== check) return data

      currentSession = data
      isUnreachable = false
      if (data) watchExpiration()
      return data
    }, () => {
      if (pendingSession !== check) return undefined

      pendingSession = undefined
      isUnreachable = true
      window.setTimeout( () => this.loadSession(), RETRY_MS )
      return undefined
    } )

    pendingSession = check ?? null
    if (!check) currentSession = null

    return pendingSession
  },

  getDiscordIntegrationLink() {
    const params = new URLSearchParams({
      client_id: clientConfig.DISCORD_CLIENT_ID,
      redirect_uri: location.origin + LOGIN_CALLBACK_PATH,
      response_type: `code`,
      scope: `identify`,
    })

    return `${DISCORD_AUTHORIZE_URL}?${params}`
  },

  setSession( data:null | SessionData ) {
    currentSession = data
    pendingSession = Promise.resolve( data )
  },

  forgetFailedLogin() {
    if (!(loginAttempt instanceof Promise)) loginAttempt = undefined
  },

  /** Remembers the page the user is on, before a link takes them to Discord's login */
  rememberReturn() {
    sessionStorage.setItem( RETURN_KEY, location.pathname + location.search )
  },

  takeReturnPath() {
    const returnPath = sessionStorage.getItem( RETURN_KEY )
    sessionStorage.removeItem( RETURN_KEY )

    return !returnPath || returnPath.startsWith( LOGIN_CALLBACK_PATH ) ? `/` : returnPath
  },

  login( method:LoginMethod, code:string ) {
    if (loginAttempt instanceof Promise) return loginAttempt

    const attempt = Session.create( method, code ).then( result => {
      loginAttempt = `code` in result ? result : undefined
      if (`code` in result) return result

      this.setSession( result )
      watchExpiration()

      return null
    } )

    loginAttempt = attempt
    return attempt
  },

  async logout() {
    Session.stopExpirationTimer()
    await Session.delete()
    this.setSession( null )
  },
}

/** Logs the user out on this page too once the session expires */
function watchExpiration() {
  Session.resetExpirationTimer( () => auth.setSession( null ) )
}
