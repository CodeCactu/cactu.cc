import { getCookie } from "@lib/core/functions"
import { clientConfig } from "@/config.client"

type RawUser = {
  id: number
  name: string
  avatarUri: null | string
}

export type SessionData = {
  expiresAt: number
  user: RawUser
  /** Permissions and patterns (`*`, `satellite.*`) */
  permissions: string[]
}

export type LoginFailure = { code: LoginErrorCode }

type LoginErrorCode =
  | `MISSING_CODE`
  | `OBSOLETE_CODE`
  | `UNKNOWN_FAILURE`
  | `INVALID_LOGIN_CODE`
  | `TOO_MANY_ATTEMPTS`
  | `UNREACHABLE`

type SessionRes = { code: string } | SessionData

const LOGIN_METHODS = [ `discord`, `cactu-discord-bot` ] as const
export type LoginMethod = typeof LOGIN_METHODS[ number ]

/**
 * The longest wait for one expiry check, in ms: `setTimeout` can't wait past 2³¹ ms (about 24.8 days) and fires at once
 * instead, so a longer session is checked again every day
 */
const MAX_CHECK_DELAY = 24 * 60 * 60 * 1000

/** How close to its end a session already counts as expired, in ms */
const EXPIRY_MARGIN = 10 * 1000

export default class Session {
  static #expirationTimerId = -1 // eslint-disable-line sonarjs/public-static-readonly
  static #data: undefined | null | Promise<null | SessionData> = undefined // eslint-disable-line sonarjs/public-static-readonly
  static readonly expirationCookiename = `sessionExpiresAt`

  static create( method:LoginMethod, code:string ) {
    return fetch( `${clientConfig.BACKEND_ORIGIN}/api/v1/auth/sessions`, {
      method: `POST`,
      credentials: `include`,
      body: JSON.stringify({ method, code }),
    } ).then<LoginFailure | SessionData>( res => res.json() )
      .catch( () => ({ code:`UNREACHABLE` }) satisfies LoginFailure )
      .then( result => {
        if (!(`code` in result)) Session.#data = Promise.resolve( result )
        return result
      } )
  }

  /**
   * The session the cookie stands for: its data, or null when the backend says there is none. When the backend can't be
   * reached (no answer, or a server error) it rejects instead: the user may well be logged in, so that is not "no session".
   * A rejected check is not kept, so the next call asks again
   */
  static get() {
    if (!Session.checkExistance()) return null
    if (Session.checkIsInitialised()) return Session.#data

    Session.#data = fetch( `${clientConfig.BACKEND_ORIGIN}/api/v1/auth/sessions/@my`, { credentials:`include` } )
      .then<SessionRes>( res => {
        if (res.status >= 500) throw new Error( `Cactu backend: the session check failed with ${res.status}` )
        return res.json()
      } )
      .then( data => `code` in data ? null : data )
      .catch( (error:unknown) => {
        Session.#data = undefined
        throw error
      } )

    return Session.#data
  }

  static delete() {
    return fetch( `${clientConfig.BACKEND_ORIGIN}/api/v1/auth/sessions/@my`, { credentials:`include`, method:`DELETE` } )
  }

  static checkExistance() {
    const existance = !!getCookie( Session.expirationCookiename )
    if (!existance) Session.#data = null
    return !!existance
  }

  static checkIsInitialised() {
    return Session.#data === null || Session.#data instanceof Promise
  }

  static getExpirationDate() {
    const expiration = getCookie( Session.expirationCookiename )
    return !expiration ? null : new Date( expiration )
  }

  /** Watches the session's end: once it's over (or its cookie is gone), deletes it and calls `onExpire` */
  static resetExpirationTimer( onExpire:() => void ) {
    const expiresAt = getCookie( Session.expirationCookiename )
    const timeLeft = expiresAt ? new Date( expiresAt ).getTime() - Date.now() : 0

    Session.stopExpirationTimer()

    if (timeLeft < EXPIRY_MARGIN) {
      Session.#data = null
      onExpire()
      return Session.delete()
    }

    Session.#expirationTimerId = window.setTimeout( () => Session.resetExpirationTimer( onExpire ), Math.min( timeLeft, MAX_CHECK_DELAY ) )
  }

  static stopExpirationTimer() {
    window.clearTimeout( Session.#expirationTimerId )
  }
}

export function isLoginMethod( value:null | string ): value is LoginMethod {
  return LOGIN_METHODS.some( method => method === value )
}
