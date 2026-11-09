import { measureFaintness, measureSpellAge, spell, type SpellMark } from "./spell"
import { getDitherLevel } from "./canvas"
import type { SparkKind, TrailStyle } from "./types"

type TrailCell = { x: number, y: number, size: number, isCharged: boolean, faintness: number } & SpellMark
type Spark = { kind: SparkKind, color: string, x: number, y: number, createdAt: number, life: number, phase: number }
type Mote = { x: number, y: number, velocityX: number, velocityY: number, createdAt: number, life: number, size: number }
type Ring = { x: number, y: number, radius: number, createdAt: number }
type Point = { x: number, y: number }

export type PointerTrail = { cells: TrailCell[], sparks: Spark[], motes: Mote[], rings: Ring[], last: null | (Point & { time: number }), travel: number, isCharged: boolean }

/**
 * In world pixels and ms: how long a pixel of the trail lives, from what age it dissolves (pixels drop out in the Bayer
 * pattern, as the skies dither), its thickness at the pointer (thicker for a fast move, and while a spell is cast), the
 * most pixels it keeps, how far the pointer travels for every spark it sheds, and how many of the 16 Bayer levels drop out
 * of a faint pixel (one drawn right after a click)
 */
const TRAIL = { lifetime:750, dissolveFrom:0.5, size:1, fastSize:2, chargedSize:2, chargedFastSize:3, fastSpeed:0.45, maxCells:1500, sparkEvery:26, maxSparks:24, faintDissolve:12 }

/**
 * A released spell: how long its stroke flares in the brightest colour, one thicker; how many pixels of the stroke shed
 * a mote and the most motes; the motes' speed (world pixels per second), life (ms) and how fast they sink; and the most
 * sparks the stroke sheds
 */
const RELEASE = { flareTime:140, moteEvery:2, maxMotes:400, moteSpeed:55, moteLife:1300, moteGravity:30, maxSparks:96 }

/**
 * A click (a released stroke of a few pixels at most) is a shockwave of its own: rings growing from the clicked pixel
 * (their radii in world pixels, the inner one a little later), how long a ring lives, and a burst of bigger, faster motes
 * and a few sparks
 */
const CLICK = { maxCells:6, ringRadii:[ 28, 16 ], ringDelay:90, ringLife:650, motes:64, moteSize:2, moteSpeed:110, sparks:10 }

/** The angle between motes in a row, so even a few of them spread evenly all around */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt( 5 ))

export function createPointerTrail(): PointerTrail {
  return { cells:[], sparks:[], motes:[], rings:[], last:null, travel:0, isCharged:false }
}

/**
 * Adds the pointer's move: every pixel on the straight line from where it was, so a fast move leaves no gaps, thicker the
 * faster it went. Pixels further back on the line are a little older, so the stroke fades from its tail. Every
 * `TRAIL.sparkEvery` pixels of travel it sheds a spark, when the style has sparks. Shortly after a click it's faint: thin,
 * sparse and without sparks
 */
export function extendTrail( trail:PointerTrail, point:Point, now:number, style:TrailStyle ) {
  const last = trail.last
  trail.last = { ...point, time:now }
  if (!last) return

  const distance = Math.hypot( point.x - last.x, point.y - last.y )
  const isFast = distance / Math.max( 1, now - last.time ) > TRAIL.fastSpeed
  const isCharged = spell.isCasting
  const faintness = isCharged ? 0 : measureFaintness( now )
  const size = isCharged ? (isFast ? TRAIL.chargedFastSize : TRAIL.chargedSize) : (isFast && !faintness ? TRAIL.fastSize : TRAIL.size)
  const steps = Math.max( 1, Math.round( distance ) )

  if (isCharged) trail.isCharged = true

  for (let step = 1;  step <= steps;  step++) {
    const x = Math.round( last.x + (point.x - last.x) * step / steps )
    const y = Math.round( last.y + (point.y - last.y) * step / steps )
    const head = trail.cells[ 0 ]
    if (head && head.x === x && head.y === y) continue

    trail.cells.unshift({ x, y, size, isCharged, faintness, createdAt:now - (steps - step) * 1.5 })
  }

  trail.cells.length = Math.min( trail.cells.length, TRAIL.maxCells )
  if (!style.sparks || faintness) return

  trail.travel += distance

  for (;  trail.travel > TRAIL.sparkEvery;  trail.travel -= TRAIL.sparkEvery) {
    if (trail.sparks.length < TRAIL.maxSparks) trail.sparks.push( createSpark( point, now, style.sparks ) )
  }
}

/** Starts a spell's stroke at the pressed pixel: a thick charged pixel, which the next moves continue from */
export function chargeTrail( trail:PointerTrail, point:Point, now:number ) {
  trail.isCharged = true
  trail.last = { ...point, time:now }
  trail.cells.unshift({ ...point, size:TRAIL.chargedFastSize, isCharged:true, faintness:0, createdAt:now })
}

/**
 * The trail as a small comet: each pixel steps down the colour ramp as it ages, thins to one pixel, and in the last part
 * of its life drops out in the Bayer pattern instead of fading. Drawn oldest first, so the pointer's end lies on top. A
 * released spell's stroke flares, then bursts into motes and sparks
 */
export function drawPointerTrail( ctx:CanvasRenderingContext2D, trail:PointerTrail, time:number, { ramp, sparks }:TrailStyle ) {
  if (trail.isCharged && !spell.isCasting) burstSpell( trail, time, sparks )

  const agedCells = trail.cells.map( cell => ({ cell, age:measureCellAge( cell, time ) }) ).filter( ({ age }) => age < 1 )
  trail.cells = agedCells.map( ({ cell }) => cell )

  for (const { cell, age } of agedCells.toReversed()) {
    const dissolved = Math.max( (age - TRAIL.dissolveFrom) / (1 - TRAIL.dissolveFrom) * 16, cell.faintness * TRAIL.faintDissolve )
    if (getDitherLevel( cell.x, cell.y ) < dissolved) continue

    const isFlaring = cell.releasedAt !== undefined && time - cell.releasedAt < RELEASE.flareTime
    const size = Math.max( 1, Math.round( cell.size * (1 - age) + age ) ) + (isFlaring ? 1 : 0)
    const offset = Math.floor( size / 2 )

    ctx.fillStyle = isFlaring ? ramp[ 0 ]! : getRampColor( ramp, age )
    ctx.fillRect( cell.x - offset, cell.y - offset, size, size )
  }

  drawRings( ctx, trail.rings, time, ramp )
  drawMotes( ctx, trail.motes, time, ramp )
  drawSparks( ctx, trail.sparks, time )
}

function measureCellAge( cell:TrailCell, time:number ) {
  return Math.max( 0, cell.isCharged ? measureSpellAge( cell, time ) : (time - cell.createdAt) / TRAIL.lifetime )
}

function getRampColor( ramp:string[], age:number ) {
  return ramp[ Math.min( ramp.length - 1, Math.floor( age * ramp.length ) ) ]!
}

/** Only the pixels of the spell just released: an earlier spell's, still dissolving, are already stamped with their release */
function burstSpell( trail:PointerTrail, time:number, sparks:TrailStyle[ `sparks` ] ) {
  const chargedCells = trail.cells.filter( cell => cell.isCharged && cell.releasedAt === undefined )
  const clickedCell = chargedCells.length <= CLICK.maxCells && chargedCells.at( -1 )

  trail.isCharged = false

  if (clickedCell) {
    burstClick( trail, clickedCell, time, sparks )
    return
  }

  const moteCount = Math.min( RELEASE.maxMotes, chargedCells.length / RELEASE.moteEvery )
  const sparkStep = Math.max( TRAIL.sparkEvery / 4, chargedCells.length / RELEASE.maxSparks )

  for (let index = 0;  index < moteCount;  index++) trail.motes.push( createMote( chargedCells[ Math.floor( index / moteCount * chargedCells.length ) ]!, time, index ) )
  if (!sparks) return

  for (let index = 0;  index < chargedCells.length;  index += sparkStep) trail.sparks.push( createSpark( chargedCells[ Math.floor( index ) ]!, time, sparks ) )
}

function burstClick( trail:PointerTrail, point:Point, time:number, sparks:TrailStyle[ `sparks` ] ) {
  spell.clickedAt = time
  CLICK.ringRadii.forEach( (radius, index) => trail.rings.push({ ...point, radius, createdAt:time + index * CLICK.ringDelay }) )

  for (let index = 0;  index < CLICK.motes;  index++) trail.motes.push( createMote( point, time, index, CLICK.moteSpeed, CLICK.moteSize ) )
  if (!sparks) return

  for (let index = 0;  index < CLICK.sparks;  index++) trail.sparks.push( createSpark( point, time, sparks ) )
}

/** A mote flies off in its own direction (the `index`th of a row of them, spread evenly all around), a little upwards on average */
function createMote( point:Point, now:number, index:number, baseSpeed = RELEASE.moteSpeed, size = 1 ): Mote {
  const angle = index * GOLDEN_ANGLE + (Math.random() - 0.5) * 0.4
  const speed = baseSpeed * (0.4 + Math.random())

  return { x:point.x, y:point.y, velocityX:Math.cos( angle ) * speed, velocityY:Math.sin( angle ) * speed - baseSpeed * 0.3, createdAt:now, life:RELEASE.moteLife * (0.6 + Math.random() * 0.8), size }
}

/** Each ring grows fast and slows down, steps down the colour ramp, and from 40% of its life drops out in the Bayer pattern */
function drawRings( ctx:CanvasRenderingContext2D, rings:Ring[], time:number, ramp:string[] ) {
  for (let index = rings.length - 1;  index >= 0;  index--) {
    const ring = rings[ index ]!
    const age = (time - ring.createdAt) / CLICK.ringLife

    if (age >= 1) {
      rings.splice( index, 1 )
      continue
    }

    if (age < 0) continue

    const radius = ring.radius * (1 - (1 - age) ** 3)
    const pointCount = Math.max( 8, Math.round( radius * Math.PI * 2 ) )

    ctx.fillStyle = getRampColor( ramp, age )

    for (let point = 0;  point < pointCount;  point++) {
      const x = Math.round( ring.x + Math.cos( point / pointCount * Math.PI * 2 ) * radius )
      const y = Math.round( ring.y + Math.sin( point / pointCount * Math.PI * 2 ) * radius )
      if (getDitherLevel( x, y ) < (age - 0.4) * 27) continue

      ctx.fillRect( x, y, 1, 1 )
    }
  }
}

/** Each mote slows down and sinks, steps down the colour ramp, and in the second half of its life drops out in the Bayer pattern */
function drawMotes( ctx:CanvasRenderingContext2D, motes:Mote[], time:number, ramp:string[] ) {
  for (let index = motes.length - 1;  index >= 0;  index--) {
    const mote = motes[ index ]!
    const age = (time - mote.createdAt) / mote.life

    if (age >= 1) {
      motes.splice( index, 1 )
      continue
    }

    const seconds = (time - mote.createdAt) / 1000
    const travel = seconds * (1 - age / 2)
    const x = Math.round( mote.x + mote.velocityX * travel )
    const y = Math.round( mote.y + mote.velocityY * travel + RELEASE.moteGravity * seconds * seconds )
    if (getDitherLevel( x, y ) < (age - 0.5) * 32) continue

    const size = age < 0.3 ? mote.size : 1

    ctx.fillStyle = getRampColor( ramp, age )
    ctx.fillRect( x, y, size, size )
  }
}

function createSpark( point:Point, now:number, { kind, color }:{ kind: SparkKind, color: string } ): Spark {
  const spread = () => Math.round( (Math.random() - 0.5) * 8 )

  return { kind, color, x:point.x + spread(), y:point.y + spread(), createdAt:now, life:kind.life * (0.7 + Math.random() * 0.6), phase:Math.random() * 6 }
}

/** Each spark as its kind draws it, gone at the end of its life */
function drawSparks( ctx:CanvasRenderingContext2D, sparks:Spark[], time:number ) {
  for (let index = sparks.length - 1;  index >= 0;  index--) {
    const spark = sparks[ index ]!
    const age = (time - spark.createdAt) / spark.life

    if (age >= 1) {
      sparks.splice( index, 1 )
      continue
    }

    ctx.fillStyle = spark.color
    spark.kind.draw( ctx, spark, age, (time - spark.createdAt) / 1000 )
  }
}
