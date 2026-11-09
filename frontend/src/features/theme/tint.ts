/**
 * The per-character colours, each the token of its name: the page's light (`--glow`). Registered with `@property`, so it
 * fades between characters
 */
export type Tint = { glow: string }

const TINT_NAMES = [ `glow` ] as const

export function applyTint( tint:Tint ) {
  for (const name of TINT_NAMES) document.documentElement.style.setProperty( `--${name}`, tint[ name ] )
}

/** Where the shown tint comes from: the URL's `param`, the session's `storageKey`, and whether this page draws a new one */
export type TintSource = { param: string, storageKey: string, isDrawnAnew: boolean }

/**
 * A script for `<head>` that tints the page before its first paint (the server does not know the shown character): the
 * tint in the URL's `param`; or else, on a page that draws anew (the home page), a random one; or else the one kept for
 * the session, or a random one on the session's first page. The shown id is kept for the session and left in
 * `<html data-tint>`, for the page's scripts to show the same. Each tint is packed into one string of its six-digit hex
 * colours (`5b8ff0`), in TINT_NAMES' order
 */
export function createTintScript( tints:Record<string, Tint>, source:TintSource ) {
  const packed = Object.fromEntries( Object.entries( tints ).map( ([ id, tint ]) => [ id, TINT_NAMES.map( name => tint[ name ].slice( 1, 7 ) ).join( `` ) ] ) )
  return `(${applyShownTint.toString()})(${JSON.stringify( packed )},${JSON.stringify( TINT_NAMES )},${JSON.stringify( source )})`
}

/** Runs on its own in the page, so it uses nothing from outside itself */
function applyShownTint( tints:Record<string, string>, names:readonly string[], { param, storageKey, isDrawnAnew }:TintSource ) {
  const ids = Object.keys( tints )
  const chosenId = new URLSearchParams( location.search ).get( param )
  const keptId = isDrawnAnew ? null : sessionStorage.getItem( storageKey )
  const knownId = [ chosenId, keptId ].find( id => id && tints[ id ] )
  const id = knownId ?? ids[ Math.floor( Math.random() * ids.length ) ]!
  const packed = tints[ id ]!

  sessionStorage.setItem( storageKey, id )
  document.documentElement.dataset.tint = id
  names.forEach( (name, index) => document.documentElement.style.setProperty( `--${name}`, `#${packed.slice( index * 6, index * 6 + 6 )}` ) )
}
