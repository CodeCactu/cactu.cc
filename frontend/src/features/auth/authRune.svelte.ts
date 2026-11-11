import { clientConfig } from "@/config.client"
import Session, { type SessionData } from "./Session"

/** Discord's login page, which sends the user back with a `code` (RailAccount turns it into a session) */
const DISCORD_AUTHORIZE_URL = `https://discord.com/oauth2/authorize`

/** Where the user was when they went to log in: Discord sends everyone back to the home page, the login takes them on there */
const RETURN_KEY = `cactu.loginReturn`

/** How long to wait before asking an unreachable backend about the session again, in ms */
const RETRY_MS = 15_000

let currentSession = $state<undefined | null | SessionData>( undefined )
let pendingSession:undefined | null | Promise<undefined | null | SessionData> = undefined
let isUnreachable = $state( false )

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

  async loadSession() {
    if (pendingSession !== undefined) return pendingSession

    const session = Session.get()

    pendingSession = !session ? session : session.then( data => {
      currentSession = data
      isUnreachable = false
      if (data) watchExpiration()
      return data
    }, () => {
      pendingSession = undefined
      isUnreachable = true
      window.setTimeout( () => this.loadSession(), RETRY_MS )
      return undefined
    } )

    if (!pendingSession) {
      currentSession = pendingSession
    }

    return pendingSession
  },

  getDiscordIntegrationLink() {
    const params = new URLSearchParams({
      client_id: clientConfig.DISCORD_CLIENT_ID,
      redirect_uri: location.origin,
      response_type: `code`,
      scope: `identify`,
    })

    return `${DISCORD_AUTHORIZE_URL}?${params}`
  },

  setSession( data:null | SessionData ) {
    currentSession = data
    if (!data) pendingSession = data
  },

  /** Remembers the page the user is on, before a link takes them to Discord's login */
  rememberReturn() {
    sessionStorage.setItem( RETURN_KEY, location.pathname + location.search )
  },

  /** Turns Discord's `code` into a session, then takes the user back to the page they logged in from */
  async login( code:string ) {
    const data = await Session.create( code )
    const returnTo = sessionStorage.getItem( RETURN_KEY )

    this.setSession( data )
    sessionStorage.removeItem( RETURN_KEY )
    if (!data) return

    watchExpiration()
    if (returnTo && returnTo !== location.pathname + location.search) location.replace( returnTo )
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
