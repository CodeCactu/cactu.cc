import { createPixelLayer, drawPixelMap } from "./canvas"
import type { PixelMap, Sheet, WorldCharacter } from "./types"

/** A character in a running world: where it is, which way it faces, and how long it still waits before walking on */
export type Walker = WorldCharacter & {
  x: number
  y: number
  minX: number
  maxX: number
  direction: number
  pauseLeft: number
  isHidden: boolean
}

type Rect = { left: number, top: number, right: number, bottom: number }

const sheetImages = new Map<Sheet, Promise<CanvasImageSource>>()

/** The sheet as an image: loaded from its URL, its canvas, or drawn from its stand-in. Loaded once */
export function loadSheet( sheet:Sheet ) {
  const { source } = sheet
  const loaded = sheetImages.get( sheet ) ?? (typeof source === `string` ? loadImage( source ) : Promise.resolve( source instanceof HTMLCanvasElement ? source : drawStandInSheet( sheet, source ) ))

  sheetImages.set( sheet, loaded )
  return loaded
}

/** A still frame (idle, facing right) of a sheet, as a data URL, for a portrait */
export async function createPortrait( sheet:Sheet ) {
  const image = await loadSheet( sheet )
  const { canvas, ctx } = createPixelLayer( sheet.width, sheet.height )

  ctx.drawImage( image, 0, sheet.height + 1, sheet.width, sheet.height, 0, 0, sheet.width, sheet.height )

  return canvas.toDataURL()
}

/** Puts the character at its start, inside its walking range, or hides it when it would stand on another one */
export function placeWalker( character:WorldCharacter, walkers:Walker[], width:number, groundY:number, margin:number ): Walker {
  const { sheet } = character
  const altitude = Math.round( (character.altitude ?? 0) * (groundY - sheet.height) )
  const [ minFraction, maxFraction ] = character.walkRange ?? [ 0, 1 ]
  const minX = Math.max( margin, Math.round( minFraction * width ) )
  const maxX = Math.min( width - margin - sheet.width, Math.round( maxFraction * width ) )
  const x = Math.min( maxX, Math.max( minX, Math.round( character.startX * width ) ) )
  const y = groundY - sheet.height + (character.isFloating ? -altitude : 1)
  const walker = { ...character, x, y, minX, maxX, direction:-1, pauseLeft:1 + (character.phase ?? 0) * 0.4, isHidden:false }

  walker.isHidden = walkers.some( other => !other.isHidden && isOverlapping( measureWalkerRect( walker, x ), measureWalkerRect( other, other.x ) ) )

  return walker
}

/**
 * Moves a walker one frame (it turns back at its range's ends and at another walker it walks into) and draws it: idle or
 * walking rows of its sheet, floating ones bobbing. Walkers on the ground follow its height under their middle
 */
export function updateWalker( ctx:CanvasRenderingContext2D, walker:Walker, walkers:Walker[], image:CanvasImageSource, frame:{ time: number, deltaSeconds: number, shiftX: number, getGroundTop: (x:number) => number } ) {
  if (walker.isHidden) return

  const { sheet } = walker
  const { time, deltaSeconds, shiftX, getGroundTop } = frame
  const phase = walker.phase ?? 0
  const isMoving = Boolean( walker.walkRange ) && walker.pauseLeft <= 0

  if (isMoving) {
    const nextX = walker.x + walker.direction * (walker.speed ?? 9) * deltaSeconds
    const nextRect = measureWalkerRect( walker, nextX )
    const isAtEdge = nextX <= walker.minX || nextX >= walker.maxX

    // Walkers turn back when they bump into each other, but only the one walking towards the other
    const isAtOther = walkers.some( other => other !== walker && !other.isHidden && Math.sign( other.x - walker.x ) === walker.direction && isOverlapping( nextRect, measureWalkerRect( other, other.x ) ) )

    if (isAtEdge || isAtOther) {
      walker.direction *= -1
      walker.pauseLeft = 2.5
    } else {
      walker.x = nextX
    }
  } else {
    walker.pauseLeft -= deltaSeconds
  }

  const isFacingRight = walker.direction > 0
  const row = walker.isFloating ? (isFacingRight ? 2 : 3) : isMoving ? (isFacingRight ? 3 : 2) : (isFacingRight ? 1 : 0)
  const frameTime = walker.isFloating || isMoving ? 140 : 180

  if (!walker.isFloating) walker.y = getGroundTop( walker.x + sheet.width / 2 ) - sheet.height + 1

  const bob = walker.isFloating ? Math.round( Math.sin( time / 600 + phase ) * 2 ) : 0
  const column = Math.floor( time / frameTime + phase * 3 ) % 8

  ctx.drawImage( image, column * (sheet.width + 1), row * (sheet.height + 1), sheet.width, sheet.height, Math.round( walker.x ) + shiftX, walker.y + bob, sheet.width, sheet.height )
}

function loadImage( source:string ) {
  const image = new Image()
  image.src = source

  return image.decode().then( () => image )
}

/** The real sheets' layout from one picture: idle rows blink once, walking rows bob */
function drawStandInSheet( sheet:Sheet, { rows, palette }:PixelMap ) {
  const { canvas, ctx } = createPixelLayer( (sheet.width + 1) * 8, (sheet.height + 1) * 4 )

  for (let row = 0;  row < 4;  row++) for (let column = 0;  column < 8;  column++) {
    const isWalking = row >= 2
    const lift = isWalking ? [ 0, 1, 1, 0, 0, 1, 1, 0 ][ column ]! : 0
    const isBlinking = !isWalking && column === 6
    const framePalette = isBlinking ? { ...palette, w:palette.b ?? ``, k:palette.b ?? `` } : palette

    drawPixelMap( ctx, rows, framePalette, column * (sheet.width + 1), row * (sheet.height + 1) + 1 - lift, row % 2 === 0 )
  }

  return canvas
}

function measureWalkerRect( walker:Walker, x:number ): Rect {
  const bob = walker.isFloating ? 2 : 0
  return { left:x, top:walker.y - bob, right:x + walker.sheet.width, bottom:walker.y + walker.sheet.height + bob }
}

function isOverlapping( a:Rect, b:Rect ) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
}
