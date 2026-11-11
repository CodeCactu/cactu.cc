import type { Palette } from "./types"

/** The 4 × 4 ordered dither: a pixel at (x, y) is lit when its threshold is below the light (0 to 16) */
export const BAYER = [
  [ 0,  8,  2,  10 ],
  [ 12, 4,  14, 6  ],
  [ 3,  11, 1,  9  ],
  [ 15, 7,  13, 5  ],
]

export function getDitherLevel( x:number, y:number ) {
  return BAYER[ y & 3 ]![ x & 3 ]!
}

export function createPixelLayer( width:number, height:number ) {
  const canvas = document.createElement( `canvas` )
  canvas.width = width
  canvas.height = height

  return { canvas, ctx:canvas.getContext( `2d`, { willReadFrequently:true } )! }
}

export function drawPixel( ctx:CanvasRenderingContext2D, color:string, x:number, y:number ) {
  ctx.fillStyle = color
  ctx.fillRect( x, y, 1, 1 )
}

export function drawPixelMap( ctx:CanvasRenderingContext2D, rows:string[], palette:Palette, left:number, top:number, isMirrored = false, scale = 1 ) {
  const width = Math.max( ...rows.map( row => row.length ) )

  rows.forEach( (row, y) => [ ...row ].forEach( (key, x) => {
    const color = palette[ key ]
    if (!color) return

    ctx.fillStyle = color
    ctx.fillRect( left + (isMirrored ? width - 1 - x : x) * scale, top + y * scale, scale, scale )
  } ) )
}

export function fillCircle( ctx:CanvasRenderingContext2D, centerX:number, centerY:number, radius:number ) {
  for (let offsetY = -Math.floor( radius );  offsetY <= radius;  offsetY++) {
    const half = Math.floor( Math.sqrt( radius ** 2 - offsetY ** 2 ) )
    ctx.fillRect( Math.round( centerX ) - half, Math.round( centerY ) + offsetY, half * 2 + 1, 1 )
  }
}
