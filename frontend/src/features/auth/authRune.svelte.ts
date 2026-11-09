import { clientConfig } from "@/config.client"
import Session, { type SessionData } from "./Session"

/** Discord's login page, which sends the user back with a `code` (RailAccount turns it into a session) */
const DISCORD_AUTHORIZE_URL = `https://discord.com/oauth2/authorize`

let currentSession = $state<undefined | null | SessionData>( undefined )
let pendingSession:undefined | null | Promise<null | SessionData> = undefined

export const auth = {
  get session() {
    return currentSession
  },

  async loadSession() {
    if (pendingSession !== undefined) return pendingSession

    const session = Session.get()

    pendingSession = !session ? session : session.then( data => {
      currentSession = data
      if (data) watchExpiration()
      return data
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

  async login( code:string ) {
    const data = await Session.create( code )

    this.setSession( data )
    if (data) watchExpiration()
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
