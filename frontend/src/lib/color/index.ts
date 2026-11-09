/* Colour helpers for hex colours (`#rrggbb`) */

export type Rgb = [red:number, green:number, blue:number]

/** The red, green and blue channels (0 to 255) of a hex colour */
export function convertHexToRgb( hex:string ) {
  const value = parseInt( hex.slice( 1, 7 ), 16 )
  return [ value >> 16, (value >> 8) & 255, value & 255 ] as Rgb
}

/** `from` moved towards `to` by `amount` (0 to 1), as a hex colour */
export function mix( from:string, to:string, amount:number ) {
  return `#${mixChannels( from, to, amount ).map( channel => channel.toString( 16 ).padStart( 2, `0` ) ).join( `` )}`
}

/** `from` moved towards `to` by `amount` (0 to 1), as a CSS `rgb()` colour */
export function mixToRgb( from:string, to:string, amount:number ) {
  return `rgb( ${mixChannels( from, to, amount ).join( `, ` )} )`
}

/** CIE L* of a hex colour: how light it looks, from 0 (black) to 100 (white) */
export function measureLightness( hex:string ) {
  const linear = convertHexToRgb( hex ).map( channel => {
    const value = channel / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  } )
  const luminance = 0.2126 * linear[ 0 ]! + 0.7152 * linear[ 1 ]! + 0.0722 * linear[ 2 ]!

  return luminance > 216 / 24389 ? 116 * Math.cbrt( luminance ) - 16 : luminance * 24389 / 27
}

/**
 * The colour brightened in small steps, its channels in proportion so it keeps its hue, until its lightness (CIE L*) reaches
 * `floor`; a lighter colour stays as it is
 */
export function liftToFloor( color:string, floor:number ) {
  const channels = convertHexToRgb( color )
  const brighten = (scale:number) => `#${channels.map( channel => Math.min( 255, Math.round( Math.max( channel, 4 ) * scale ) ).toString( 16 ).padStart( 2, `0` ) ).join( `` )}`
  let lifted = color

  for (let scale = 1.05;  measureLightness( lifted ) < floor && scale <= 8;  scale += 0.05) lifted = brighten( scale )

  return lifted
}

function mixChannels( from:string, to:string, amount:number ) {
  const fromChannels = convertHexToRgb( from )
  const toChannels = convertHexToRgb( to )

  return fromChannels.map( (channel, index) => Math.round( channel + (toChannels[ index ]! - channel) * amount ) )
}
