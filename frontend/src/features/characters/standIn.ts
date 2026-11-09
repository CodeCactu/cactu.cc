import type { PixelMap, Sheet } from "@fet/pixelWorld"

/*
  Stand-ins for the characters without sprite sheets, about the size of the real ones (Ranfisz, Evolveye). Each is drawn
  from a short description, so it has its own silhouette: a body (round, rock, blob or block) on two feet, eyes, a mouth and
  the parts that make the character, shaded from the top left and outlined like the real sprites. They face right; the
  palette keys are o outline, l light, b base, s shade, w eye white, k pupil (w and k blink)
*/

type StandInPart =
  | { type: `ellipse`, x: number, y: number, rx: number, ry: number, key: string }
  | { type: `rect`, x: number, y: number, w: number, h: number, key: string }
  | { type: `map`, x: number, y: number, rows: string[] }

export type StandIn = {
  width: number
  height: number
  body: { shape: `round` | `rock` | `blob` | `block`, x: number, y: number, rx: number, ry: number }
  palette: Record<string, string>
  parts?: StandInPart[]
  marks?: [number, number, string][]
  eyes?: { y: number, gap: number, x?: number, style?: `round` | `grumpy` | `glow` | `narrow` | `square` }
  mouth?: { y: number, type: `line` | `smile` | `frown` | `o` | `fangs`, width?: number, x?: number }
  feet?: boolean
}

/** A character's sprite sheet drawn from its stand-in's description */
export function createStandInSheet( standIn:StandIn ): Sheet {
  const picture = drawStandIn( standIn )
  return { width:standIn.width, height:picture.rows.length + 1, source:picture }
}

function drawStandIn({ width, height, body, palette, parts = [], marks = [], eyes, mouth, feet = true }:StandIn): PixelMap {
  const grid = Array.from( { length:height }, () => Array.from( { length:width }, () => `.` ) )
  const set = (x:number, y:number, key:string) => {
    if (x >= 0 && y >= 0 && x < width && y < height) grid[ y ]![ x ] = key
  }
  const fill = (left:number, top:number, fillWidth:number, fillHeight:number, key:string) => {
    for (let y = top;  y < top + fillHeight;  y++) for (let x = left;  x < left + fillWidth;  x++) set( x, y, key )
  }

  const { x:centerX, y:centerY, rx, ry } = body
  const isInBody = (x:number, y:number) => {
    const dx = (x + 0.5 - centerX) / rx
    const dy = (y + 0.5 - centerY) / ry

    if (body.shape === `block`) return Math.abs( dx ) <= 1 && Math.abs( dy ) <= 1 && !(Math.abs( dx ) > 0.9 && Math.abs( dy ) > 0.85)
    if (body.shape === `blob`) return dy > 0 ? dy <= 1 && Math.abs( dx ) <= 1 - dy * dy * 0.15 : dx * dx + dy * dy <= 1

    const wobble = body.shape === `rock` ? Math.sin( Math.atan2( dy, dx ) * 5 ) * 0.1 : 0
    return dx * dx + dy * dy <= 1 + wobble
  }

  // Feet first, so the body covers their tops
  if (feet) for (const side of [ -1, 1 ]) fill( Math.round( centerX + side * rx * 0.5 ) - 2, Math.round( centerY + ry ) - 1, 4, 3, `s` )

  // The body, lit from the top left and shaded towards the bottom right
  for (let y = 0;  y < height;  y++) for (let x = 0;  x < width;  x++) {
    if (!isInBody( x, y )) continue

    const nx = (x + 0.5 - centerX) / rx
    const ny = (y + 0.5 - centerY) / ry
    set( x, y, nx + ny < -1 ? `l` : nx * 0.4 + ny > 0.7 || nx > 0.85 ? `s` : `b` )
  }

  for (const part of parts) drawPart( part, set, fill, width, height )
  for (const [ x, y, key ] of marks) set( x, y, key )

  // Eyes look right; their whites and pupils turn into the body colour when the character blinks
  if (eyes) for (const side of [ -1, 1 ]) drawEye( eyes, Math.round( (eyes.x ?? centerX) + side * eyes.gap ), side, set, fill )

  if (mouth) drawMouth( mouth, centerX, set, fill )

  // A one pixel outline around everything, like the real sprites
  const isFilled = (x:number, y:number) => grid[ y ]?.[ x ] !== undefined && grid[ y ]![ x ] !== `.`
  const outline:[number, number][] = []

  for (let y = 0;  y < height;  y++) for (let x = 0;  x < width;  x++) {
    if (!isFilled( x, y ) && (isFilled( x - 1, y ) || isFilled( x + 1, y ) || isFilled( x, y - 1 ) || isFilled( x, y + 1 ))) outline.push([ x, y ])
  }

  for (const [ x, y ] of outline) set( x, y, `o` )

  return { rows:grid.map( row => row.join( `` ) ), palette }
}

type SetPixel = (x:number, y:number, key:string) => void
type FillPixels = (left:number, top:number, width:number, height:number, key:string) => void

function drawPart( part:StandInPart, set:SetPixel, fill:FillPixels, width:number, height:number ) {
  if (part.type === `rect`) return fill( part.x, part.y, part.w, part.h, part.key )
  if (part.type === `map`) return part.rows.forEach( (row, y) => [ ...row ].forEach( (key, x) => key !== `.` && set( part.x + x, part.y + y, key ) ) )

  for (let y = 0;  y < height;  y++) for (let x = 0;  x < width;  x++) {
    if (((x + 0.5 - part.x) / part.rx) ** 2 + ((y + 0.5 - part.y) / part.ry) ** 2 <= 1) set( x, y, part.key )
  }
}

function drawEye( eyes:NonNullable<StandIn[`eyes`]>, x:number, side:number, set:SetPixel, fill:FillPixels ) {
  const { y, style = `round` } = eyes

  if (style === `glow`) return fill( x - 1, y, 2, 2, `w` )

  if (style === `narrow`) {
    fill( x - 1, y, 3, 2, `w` )
    return fill( x + 1, y, 1, 2, `k` )
  }

  if (style === `square`) {
    fill( x - 1, y - 1, 3, 3, `w` )
    return fill( x, y, 2, 2, `k` )
  }

  fill( x - 1, y - 1, 3, 4, `w` )
  fill( x, y, 2, 2, `k` )

  // Grumpy brows slope down towards the middle
  if (style === `grumpy`) for (let index = -2;  index <= 1;  index++) set( x + index, y - 2 + (Math.sign( index + 0.5 ) === -side ? 1 : 0), `k` )
}

function drawMouth( mouth:NonNullable<StandIn[`mouth`]>, centerX:number, set:SetPixel, fill:FillPixels ) {
  const { y, type, width = 4 } = mouth
  const left = mouth.x ?? Math.round( centerX - width / 2 )

  if (type === `o`) return fill( left - 1, y, 2, 2, `k` )

  fill( left, y, width, 1, `k` )

  if (type === `smile`) {
    set( left - 1, y - 1, `k` )
    set( left + width, y - 1, `k` )
  }

  if (type === `frown`) {
    set( left - 1, y + 1, `k` )
    set( left + width, y + 1, `k` )
  }

  if (type === `fangs`) {
    set( left + 1, y + 1, `t` )
    set( left + width - 2, y + 1, `t` )
  }
}
