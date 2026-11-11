import { mix, mixToRgb } from "@lib/color"
import { createPixelLayer, getDitherLevel, drawPixel } from "./canvas"
import type { GlowingBody, SkyArt, WorldColors } from "./types"

export type SkyFrame = { width: number, groundY: number, time: number, deltaSeconds: number, shift: (depth:number) => number }

/** A short line drifting across the sky, fading in and out; now and then a thicker one in an accent colour */
type DriftingLine = {
  x: number
  y: number
  length: number
  speed: number
  opacity: number
  fadeSpeed: number
  isShowing: boolean
  isAccent: boolean
  color: string
}

type ShootingStar = { x: number, y: number, age: number }

/**
 * The sky's art, drawn between the stars and the drifting lines: auroras drifting slowly across the upper sky, a glowing
 * body, and now and then a shooting star. Built on its first frame, when the world's size is known
 */
export function createSkyArt( art:SkyArt, isMotionReduced:boolean ) {
  const shooting:ShootingStar[] = []
  let layers:undefined | { aurora?: HTMLCanvasElement, body?: { canvas: HTMLCanvasElement, x: number, y: number } }

  const build = (width:number, groundY:number) => {
    const aurora = art.aurora && createAurora( width, Math.round( groundY * 0.07 ), art.aurora )
    const bodyCanvas = art.body && createGlowingBody( art.body, art.skyColor )
    const body = art.body && bodyCanvas && {
      canvas: bodyCanvas,
      x: Math.round( art.body.x * width - bodyCanvas.width / 2 ),
      y: Math.round( art.body.y * groundY - bodyCanvas.height / 2 ),
    }

    return { aurora, body }
  }

  return (ctx:CanvasRenderingContext2D, { width, groundY, time, deltaSeconds, shift }:SkyFrame) => {
    layers ??= build( width, groundY )

    const { aurora, body } = layers

    if (aurora) {
      const offset = Math.floor( (time / 220) % aurora.width )

      ctx.globalAlpha = 0.5 + Math.sin( time / 2600 ) * 0.12
      ctx.drawImage( aurora, -offset + shift( 1 ), 0 )
      ctx.drawImage( aurora, aurora.width - offset + shift( 1 ), 0 )
      ctx.globalAlpha = 1
    }

    if (body) ctx.drawImage( body.canvas, body.x + shift( 1 ), body.y )

    if (!isMotionReduced && Math.random() < deltaSeconds * 0.25) shooting.push({ x:width * (0.2 + Math.random() * 0.8), y:groundY * Math.random() * 0.35, age:0 })

    for (const star of shooting) drawShootingStar( ctx, star, deltaSeconds, art.light )

    while (shooting[ 0 ] && shooting[ 0 ].age > 0.9) shooting.shift()
  }
}

export function createDriftingLine( width:number, maxY:number, colors:WorldColors, fromLeft = false ): DriftingLine {
  const isAccent = Math.random() > 0.92
  const length = 2 + Math.floor( Math.random() * 8 ) + (isAccent ? 3 : 0)
  const accent = colors.lineAccents[ Math.floor( Math.random() * colors.lineAccents.length ) ]

  return {
    x: fromLeft ? -length : Math.random() * width,
    y: 2 + Math.floor( Math.random() * (maxY - 2) ),
    length,
    speed: 2 + Math.random() * 8,
    opacity: Math.random(),
    fadeSpeed: 0.15 + Math.random() * 0.4,
    isShowing: Math.random() > 0.5,
    isAccent,
    color: isAccent && accent ? accent : colors.lineGray,
  }
}

/** Moves the line and fades it; past the right edge it starts again from the left as a new line */
export function updateDriftingLine( line:DriftingLine, deltaSeconds:number, width:number, maxY:number, colors:WorldColors ) {
  line.x += line.speed * deltaSeconds
  line.opacity = Math.min( 1, Math.max( 0, line.opacity + line.fadeSpeed * deltaSeconds * (line.isShowing ? 1 : -1) ) )

  if (line.opacity === 0) line.isShowing = true
  else if (line.opacity === 1) line.isShowing = false

  if (line.x > width + 10) Object.assign( line, createDriftingLine( width, maxY, colors, true ) )
}

/** Drawn in three steps of opacity, mixed into the sky's colour, so it stays pixel art */
export function drawDriftingLine( ctx:CanvasRenderingContext2D, line:DriftingLine, shiftX:number, skyColor:string ) {
  const step = Math.round( line.opacity * 3 ) / 3
  if (step === 0) return

  const x = Math.floor( line.x ) + shiftX

  ctx.fillStyle = mixToRgb( skyColor, line.color, line.isAccent ? step : step * 0.45 )
  ctx.fillRect( x, line.y, line.length, 1 )

  if (line.isAccent) ctx.fillRect( x + 1, line.y - 1, line.length - 2, 3 )
}

function drawShootingStar( ctx:CanvasRenderingContext2D, star:ShootingStar, deltaSeconds:number, light:string ) {
  star.age += deltaSeconds

  const x = Math.round( star.x - star.age * 90 )
  const y = Math.round( star.y + star.age * 45 )

  for (let tail = 0;  tail < 8;  tail++) {
    ctx.fillStyle = tail ? mix( light, `#ffffff`, 0.5 ) : `#ffffff`
    ctx.globalAlpha = 1 - tail / 8
    ctx.fillRect( x + tail * 2, y - tail, 1, 1 )
  }

  ctx.globalAlpha = 1
}

/** A disc of light with dithered rings around it, fading into the sky */
function createGlowingBody( { radius, color, rim }:GlowingBody, skyColor:string ) {
  const halo = radius + 14
  const { canvas, ctx } = createPixelLayer( halo * 2, halo * 2 )

  for (let y = 0;  y < halo * 2;  y++) for (let x = 0;  x < halo * 2;  x++) {
    const distance = Math.hypot( x + 0.5 - halo, y + 0.5 - halo )
    const dither = getDitherLevel( x, y ) / 16

    if (distance < radius) {
      const isRim = distance > radius - 2 || (distance > radius - 4 && dither < 0.5)
      drawPixel( ctx, isRim ? rim ?? mix( color, skyColor, 0.25 ) : color, x, y )
      continue
    }

    const light = 1 - (distance - radius) / (halo - radius)
    if (distance < halo && dither < light * 0.75) drawPixel( ctx, mix( skyColor, color, 0.18 + light * 0.3 ), x, y )
  }

  return canvas
}

/** Two wavy ribbons of light across the sky, dithered thin at their edges; as wide as the world, so it can repeat */
function createAurora( width:number, top:number, colors:[string, string] ) {
  const { canvas, ctx } = createPixelLayer( width, top + 40 )

  colors.forEach( (color, index) => {
    for (let x = 0;  x < width;  x++) {
      const turn = x / width * Math.PI * 2
      const center = top + Math.sin( turn * 2 + index * 2 ) * 8 + Math.sin( turn * 5 + index ) * 3 + index * 9
      const thickness = 6 + Math.sin( turn * 3 + index * 1.7 ) * 3

      for (let y = Math.floor( center - thickness );  y < center + thickness * 2.2;  y++) {
        const below = y > center ? (y - center) / (thickness * 2.2) : (center - y) / thickness
        if (getDitherLevel( x, y ) / 16 < (1 - below) * 0.7) drawPixel( ctx, color, x, y )
      }
    }
  } )

  return canvas
}
