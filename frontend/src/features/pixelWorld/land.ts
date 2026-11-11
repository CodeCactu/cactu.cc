import { convertHexToRgb } from "@lib/color"
import { createPixelLayer, getDitherLevel, fillCircle } from "./canvas"
import type { HillLayer, Terrain, WorldColors } from "./types"

const CACTUS_COLORS = { light:`#8fd14a`, base:`#5da234`, shade:`#2f6b1f`, outline:`#08070d` }

/** The sky in dithered steps of its colours, lighter towards the horizon (`groundY`) */
export function createWorldSky( width:number, height:number, groundY:number, horizonGlow:number, skyColors:string[] ) {
  const { canvas, ctx } = createPixelLayer( width, height )
  const image = ctx.createImageData( width, height )
  const palette = skyColors.map( convertHexToRgb )

  for (let y = 0;  y < height;  y++) for (let x = 0;  x < width;  x++) {
    const verticalGlow = Math.max( 0, 1 - (groundY - y) / (groundY * 0.9) )
    const value = 0.3 + verticalGlow * 2.6 * horizonGlow
    const step = Math.min( palette.length - 1, Math.floor( value + getDitherLevel( x, y ) / 16 ) )

    image.data.set( [ ...palette[ step ]!, 255 ], (y * width + x) * 4 )
  }

  ctx.putImageData( image, 0, 0 )

  return canvas
}

/** A row of hills in the terrain's shape and `color`, with its own details, and a lit `rim` along its tops */
export function createHills( terrain:Terrain, layer:HillLayer, color:string, rim:string ) {
  const { canvas, ctx } = createPixelLayer( layer.width, layer.height )
  const tops = terrain.outline( layer )

  ctx.fillStyle = color
  tops.forEach( (top, x) => ctx.fillRect( x, top, 1, layer.height - top ) )

  terrain.paint?.( ctx, tops, layer )

  ctx.fillStyle = rim
  tops.forEach( (top, x) => ctx.fillRect( x, top, 1, 1 ) )

  return canvas
}

/** The ground: a slab under its surface (one height per column), its rim running down the side of every step, sparse pebbles */
export function createGround( width:number, height:number, tops:number[], colors:WorldColors ) {
  const { canvas, ctx } = createPixelLayer( width, height )
  const getTop = (x:number) => tops[ Math.max( 0, Math.min( tops.length - 1, x ) ) ]!

  for (let x = 0;  x < width;  x++) {
    ctx.fillStyle = colors.ground
    ctx.fillRect( x, getTop( x ), 1, height - getTop( x ) )

    const step = Math.max( 1, getTop( x - 1 ) - getTop( x ) + 1, getTop( x + 1 ) - getTop( x ) + 1 )
    ctx.fillStyle = colors.groundRim
    ctx.fillRect( x, getTop( x ), 1, x > 0 && x < width - 1 ? step : 1 )
  }

  ctx.fillStyle = colors.pebble
  for (let x = 3;  x < width;  x += 7 + (x * 13) % 9) ctx.fillRect( x, getTop( x ) + 3 + (x * 7) % 9, 2, 1 )

  return canvas
}

export function createCloudPuff( size:number, colors:WorldColors ) {
  const { canvas, ctx } = createPixelLayer( size + 2, Math.ceil( size * 0.6 ) + 2 )
  const radius = size / 4

  ctx.fillStyle = colors.cloud
  fillCircle( ctx, radius + 1, canvas.height - radius - 1, radius )
  fillCircle( ctx, size / 2 + 1, canvas.height - radius * 1.6 - 1, radius * 1.4 )
  fillCircle( ctx, size - radius + 1, canvas.height - radius - 1, radius )
  ctx.fillRect( radius + 1, canvas.height - radius - 1, size - radius * 2, radius )

  // Shade only the cloud's own pixels along its bottom
  ctx.globalCompositeOperation = `source-atop`
  ctx.fillStyle = colors.cloudShade
  ctx.fillRect( 0, canvas.height - 2, canvas.width, 2 )
  ctx.globalCompositeOperation = `source-over`

  return canvas
}

/** A small cactus standing on `groundY`, outlined, with a lit left column and a shaded right one */
export function drawPixelCactus( ctx:CanvasRenderingContext2D, x:number, groundY:number, size = 1 ) {
  const trunkHeight = 9 + size * 4
  const top = groundY - trunkHeight
  // [ left, top, width, height ]: the trunk, then each arm's upright and its elbow
  const parts = [
    [ x,     top,     3, trunkHeight ],
    [ x - 3, top + 4, 2, 4           ],
    [ x - 3, top + 7, 3, 2           ],
    [ x + 4, top + 2, 2, 4           ],
    [ x + 3, top + 5, 3, 2           ],
  ] as const

  ctx.fillStyle = CACTUS_COLORS.outline
  for (const [ partX, partY, partWidth, partHeight ] of parts) ctx.fillRect( partX - 1, partY - 1, partWidth + 2, partHeight + 2 )

  for (const [ partX, partY, partWidth, partHeight ] of parts) {
    ctx.fillStyle = CACTUS_COLORS.base
    ctx.fillRect( partX, partY, partWidth, partHeight )
    ctx.fillStyle = CACTUS_COLORS.light
    ctx.fillRect( partX, partY, 1, partHeight )
    ctx.fillStyle = CACTUS_COLORS.shade
    ctx.fillRect( partX + partWidth - 1, partY + 1, 1, partHeight - 1 )
  }
}
