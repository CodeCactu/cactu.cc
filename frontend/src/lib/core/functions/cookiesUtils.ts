import getWindow from "./getWindow"

export type CookieValue = undefined | null | string | number | boolean | Date

export function getCookies(): Record<string, string> {
  if (!getWindow()) return {}

  // A value may hold `=` itself, so only the first one splits the name off
  const entries = document.cookie.split( `;` )
    .filter( pair => pair.includes( `=` ) )
    .map( pair => {
      const separator = pair.indexOf( `=` )
      return [ pair.slice( 0, separator ).trim(), decodeCookieValue( pair.slice( separator + 1 ).trim() ) ]
    } )

  return Object.fromEntries( entries )
}

export function getCookie( name:string ): undefined | string {
  return getCookies()[ name ]
}

export function setCookie( name:string, value:CookieValue, secondsToLive:number | Date, visibleForSubpaths?:boolean ) {
  if (!getWindow()) return
  if (!value) secondsToLive = new Date( 0 )

  const date = typeof secondsToLive !== `number` ? secondsToLive : new Date( Date.now() + (secondsToLive ?? 0) * 1000 )
  const expires = `expires=${date.toUTCString()}`
  document.cookie = [
    `${name}=${encodeURIComponent( String( value || `` ) )}`,
    `${expires}`,
    `path=/`,
    visibleForSubpaths && `Domain=.${window.location.hostname.match( /[^.]+\.[^.]+$/ )?.[ 0 ] ?? window.location.hostname}`,
  ].filter( Boolean ).join( `; ` )
}

export function deleteCookie( name:string ) {
  document.cookie = `${name}=''; Max-Age=1; path=/`
}

/** A value set by someone else may hold a lone `%`, which can't be decoded: then it is kept as it is */
function decodeCookieValue( value:string ) {
  try {
    return decodeURIComponent( value )
  } catch {
    return value
  }
}
