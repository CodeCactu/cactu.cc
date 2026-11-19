import { chargeTrail, createPointerTrail, drawPointerTrail, extendTrail } from "./trail"
import { loadSheet, placeWalker, updateWalker, type Walker } from "./sprites"
import { castSpell, releaseSpell, spell } from "./spell"
import { createDriftingLine, createSkyArt, drawDriftingLine, updateDriftingLine } from "./sky"
import { createCloudPuff, createGround, createHills, createWorldSky, drawPixelCactus } from "./land"
import { drawPixelMap } from "./canvas"
import type { Prop, WorldScene } from "./types"

/** World pixels around the edges, so the parallax never shows a gap */
const MARGIN = 4

/**
 * On touch, how long a finger must stay on the world before it casts a spell (ms), and how far it may move meanwhile (px):
 * a quicker move is a swipe, which scrolls the page
 */
const TOUCH_HOLD = { ms:300, slop:8 }

/**
 * A living pixel world drawn on `canvas`, filling the canvas's positioned parent: a dithered sky with stars and its art,
 * drifting lines and clouds, far and near hills, the ground with its props and cacti, characters walking or floating (a
 * pickable one is picked by a click), and the pointer's trail. The layers move with the pointer by whole pixels, further layers less. Resolves once the sprites
 * are loaded and the first frame is coming; `destroy` stops it and clears the canvas, ready for another world
 */
export async function createPixelWorld( canvas:HTMLCanvasElement, scene:WorldScene ) {
  const { pixel, colors, terrain } = scene
  const isMotionReduced = matchMedia( `(prefers-reduced-motion: reduce)` ).matches
  const area = canvas.parentElement!
  const { width:areaWidth, height:areaHeight } = area.getBoundingClientRect()
  const width = Math.ceil( areaWidth / pixel ) + MARGIN * 2
  const height = Math.ceil( areaHeight / pixel ) + MARGIN * 2
  const ctx = canvas.getContext( `2d`, { willReadFrequently:true } )!
  const groundY = height - scene.groundHeight - MARGIN
  const trail = scene.trail

  canvas.width = width
  canvas.height = height
  canvas.style.position = `absolute`
  canvas.style.imageRendering = `pixelated`
  canvas.style.inset = `${-MARGIN * pixel}px`
  canvas.style.width = `${width * pixel}px`
  canvas.style.height = `${height * pixel}px`
  canvas.style.userSelect = `none`
  canvas.style.setProperty( `-webkit-touch-callout`, `none` )

  // Things standing on the ground follow its height: getGroundTop( x ) is its surface under world column x (its canvas starts
  // 10 columns to the left). Without ground, things stand on the ground line, in the air
  const groundTops = scene.ground?.surface( width + 20, groundY ) ?? Array.from( { length:width + 20 }, () => groundY )
  const getGroundTop = (x:number) => groundTops[ Math.max( 0, Math.min( groundTops.length - 1, Math.round( x ) + 10 ) ) ]!

  // Taller hills are also wider, so their shapes keep their proportions
  const [ farHeight, nearHeight ] = scene.hillHeights
  const sky = createWorldSky( width, height, groundY, scene.horizonGlow, colors.sky )
  const farLayer = { width:width + 20, height, baseY:groundY - 2, amplitude:farHeight, seed:1, stretch:Math.max( 1, farHeight / 22 ), isFar:true }
  const nearLayer = { width:width + 20, height, baseY:groundY + 1, amplitude:nearHeight, seed:2, stretch:Math.max( 1, nearHeight / 12 ), isFar:false }
  const farHills = createHills( terrain, farLayer, colors.farHills, colors.farRim )
  const nearHills = createHills( terrain, nearLayer, colors.nearHills, colors.nearRim )
  const ground = scene.ground && createGround( width + 20, height, groundTops, colors )
  const skyArt = scene.skyArt && createSkyArt( scene.skyArt, isMotionReduced )

  const stars = Array.from( { length:Math.round( width * groundY / 900 ) }, () => ({ x:Math.random() * width, y:Math.random() * (groundY - 30), phase:Math.random() * 6 }) )
  const lines = Array.from( { length:scene.lineCount }, () => createDriftingLine( width, groundY - 6, colors ) )
  const clouds = Array.from( { length:scene.driftingClouds }, (_, index) => ({ image:createCloudPuff( 12 + (index % 3) * 6, colors ), x:Math.random() * width, y:2 + Math.random() * groundY * 0.7, speed:1 + Math.random() * 2 }) )

  const getPropTop = (prop:Prop) => {
    const scale = prop.scale ?? 1
    if (prop.y !== undefined) return Math.round( prop.y * groundY )

    return getGroundTop( prop.x * width + prop.rows[ 0 ]!.length * scale / 2 ) + (prop.back ? 1 : 0) - prop.rows.length * scale
  }
  const drawProps = (props:Prop[], time:number, shiftX:number) => {
    for (const prop of props) {
      const isHidden = prop.twinkle && Math.sin( time / 900 + prop.x * 47 ) < -0.5
      if (!isHidden) drawPixelMap( ctx, prop.rows, prop.palette, Math.round( prop.x * width ) + shiftX, getPropTop( prop ), false, prop.scale )
    }
  }

  const skyProps = scene.props.filter( prop => prop.y !== undefined )
  const backProps = scene.props.filter( prop => prop.y === undefined && prop.back )
  const groundProps = scene.props.filter( prop => prop.y === undefined && !prop.back )

  const images = await Promise.all( scene.characters.map( character => loadSheet( character.sheet ) ) )
  const walkers = scene.characters.reduce<Walker[]>( (placed, character) => [ ...placed, placeWalker( character, placed, width, groundY, MARGIN ) ], [] )

  const pointer = { x:0, targetX:0 }
  const pointerTrail = createPointerTrail()
  const getShift = (depth:number) => Math.round( -pointer.x * depth )
  const convertToWorldPoint = (event:Pick<PointerEvent, `clientX` | `clientY`>, box:DOMRect) => ({ x:Math.floor( (event.clientX - box.left) / pixel ) + MARGIN, y:Math.floor( (event.clientY - box.top) / pixel ) + MARGIN })

  // The pickable character under the pointer, where it is drawn (walkers stand in the ground's layer)
  const findPickable = (event:Pick<PointerEvent, `clientX` | `clientY`>) => {
    const { x, y } = convertToWorldPoint( event, area.getBoundingClientRect() )
    const left = x - getShift( 8 )

    return walkers.find( walker => {
      const isUnder = left >= walker.x && left < walker.x + walker.sheet.width && y >= walker.y && y < walker.y + walker.sheet.height
      return walker.onPick && !walker.isHidden && isUnder
    } )
  }

  // Besides the parallax the pointer leaves a trail of light pixels; leaving the world ends the stroke
  const handlePointerMove = (event:PointerEvent) => {
    const box = area.getBoundingClientRect()
    const isInside = event.clientX > box.left && event.clientX < box.right && event.clientY > box.top && event.clientY < box.bottom

    pointer.targetX = event.clientX / innerWidth - 0.5

    const picked = isInside ? findPickable( event ) : undefined
    canvas.style.cursor = picked ? `pointer` : ``
    canvas.title = picked?.label ?? ``

    // A finger isn't followed between touches: on touch there is only a spell's stroke, no plain trail
    const isTouchWithoutSpell = event.pointerType === `touch` && !spell.isCasting

    if (!isInside || !trail || isTouchWithoutSpell) {
      pointerTrail.last = null
      return
    }

    extendTrail( pointerTrail, convertToWorldPoint( event, box ), performance.now(), trail )
  }

  // Pressing on the world casts a spell (spell.ts) from the pressed pixel, so even a click bursts there; the page's text
  // isn't selected meanwhile. A finger first has to stay still a moment (holdTouch). A pickable character is clicked instead
  const handlePointerDown = (event:PointerEvent) => {
    if (!trail || event.button !== 0 || findPickable( event )) return
    if (event.pointerType === `touch`) return holdTouch( event )

    event.preventDefault()
    startSpell( event )
  }

  const startSpell = (point:Pick<PointerEvent, `clientX` | `clientY`>) => {
    castSpell()
    chargeTrail( pointerTrail, convertToWorldPoint( point, area.getBoundingClientRect() ), performance.now() )
  }

  // On touch the page must still scroll under a finger (the hero fills most of a phone's screen). A finger kept still for a
  // moment casts the spell and then draws (preventTouchScroll stops the page meanwhile); a tap bursts at once, as a click
  // does; a move before the moment is a swipe, left to the browser
  const holdTouch = (down:PointerEvent) => {
    const pressedAt = { clientX:down.clientX, clientY:down.clientY }
    let timeout = 0

    const stopWaiting = () => {
      clearTimeout( timeout )
      removeEventListener( `pointermove`, watchMove )
      removeEventListener( `pointerup`, tap )
      removeEventListener( `pointercancel`, stopWaiting )
    }
    const watchMove = (event:PointerEvent) => {
      const distance = Math.hypot( event.clientX - pressedAt.clientX, event.clientY - pressedAt.clientY )
      if (event.pointerId === down.pointerId && distance > TOUCH_HOLD.slop) stopWaiting()
    }
    const tap = () => {
      stopWaiting()
      startSpell( pressedAt )
      releaseSpell()
    }

    timeout = window.setTimeout( () => {
      stopWaiting()
      startSpell( pressedAt )
    }, TOUCH_HOLD.ms )

    addEventListener( `pointermove`, watchMove )
    addEventListener( `pointerup`, tap )
    addEventListener( `pointercancel`, stopWaiting )
  }

  // A stroke ends when the finger lifts, so the next touch never draws a line from where this one ended
  const endTouchStroke = (event:PointerEvent) => {
    if (event.pointerType === `touch`) pointerTrail.last = null
  }

  // While a finger casts a spell it draws: the page doesn't scroll under it, and a long press opens no menu
  const preventTouchScroll = (event:TouchEvent) => {
    if (spell.isCasting && event.cancelable) event.preventDefault()
  }
  const preventMenu = (event:Event) => {
    if (spell.isCasting) event.preventDefault()
  }

  const handleClick = (event:MouseEvent) => findPickable( event )?.onPick?.()

  let isRunning = true
  let isVisible = true
  let frameId = 0
  let lastTime = performance.now()

  const drawFrame = (time:number) => {
    if (!isRunning || !isVisible) {
      frameId = 0
      return
    }

    const deltaSeconds = Math.min( (time - lastTime) / 1000, 0.1 )

    lastTime = time
    pointer.x += (pointer.targetX - pointer.x) * Math.min( 1, deltaSeconds * 4 )

    ctx.drawImage( sky, 0, 0 )

    ctx.fillStyle = colors.star
    for (const star of stars) if (Math.sin( time / 700 + star.phase ) >= -0.6) ctx.fillRect( Math.floor( star.x + getShift( 1 ) ), Math.floor( star.y ), 1, 1 )

    skyArt?.( ctx, { width, groundY, time, deltaSeconds, shift:getShift } )

    for (const line of lines) {
      updateDriftingLine( line, deltaSeconds, width, groundY - 6, colors )
      drawDriftingLine( ctx, line, getShift( 2 ), colors.sky[ 1 ] ?? colors.sky[ 0 ]! )
    }

    for (const cloud of clouds) {
      cloud.x += cloud.speed * deltaSeconds
      if (cloud.x > width + 10) cloud.x = -cloud.image.width - 10

      ctx.drawImage( cloud.image, Math.round( cloud.x ) + getShift( 2 ), Math.round( cloud.y ) )
    }

    drawProps( skyProps, time, getShift( 2 ) )

    ctx.drawImage( farHills, getShift( 3 ) - 10, 0 )
    ctx.drawImage( nearHills, getShift( 5 ) - 10, 0 )
    drawProps( backProps, time, getShift( 6 ) )
    if (ground) ctx.drawImage( ground, getShift( 8 ) - 10, 0 )

    for (const cactus of scene.cacti) drawPixelCactus( ctx, Math.round( cactus.x * width ) + getShift( 8 ), getGroundTop( cactus.x * width + 3 ), cactus.size )
    drawProps( groundProps, time, getShift( 8 ) )

    walkers.forEach( (walker, index) => updateWalker( ctx, walker, walkers, images[ index ]!, { time, deltaSeconds, shiftX:getShift( 8 ), getGroundTop } ) )

    if (trail) drawPointerTrail( ctx, pointerTrail, time, trail )

    frameId = requestAnimationFrame( drawFrame )
  }

  // Off screen the world stops drawing, and back in view it goes on from where it was
  const visibilityObserver = new IntersectionObserver( ([ entry ]) => {
    isVisible = entry?.isIntersecting ?? true
    if (!isVisible || frameId || !isRunning) return

    lastTime = performance.now()
    frameId = requestAnimationFrame( drawFrame )
  } )

  addEventListener( `pointermove`, handlePointerMove )
  addEventListener( `touchmove`, preventTouchScroll, { passive:false } )
  addEventListener( `pointerup`, endTouchStroke )
  addEventListener( `pointercancel`, endTouchStroke )
  canvas.addEventListener( `pointerdown`, handlePointerDown )
  canvas.addEventListener( `contextmenu`, preventMenu )
  canvas.addEventListener( `click`, handleClick )
  visibilityObserver.observe( canvas )
  frameId = requestAnimationFrame( drawFrame )

  return {
    destroy() {
      isRunning = false
      cancelAnimationFrame( frameId )
      visibilityObserver.disconnect()
      removeEventListener( `pointermove`, handlePointerMove )
      removeEventListener( `touchmove`, preventTouchScroll )
      removeEventListener( `pointerup`, endTouchStroke )
      removeEventListener( `pointercancel`, endTouchStroke )
      canvas.removeEventListener( `pointerdown`, handlePointerDown )
      canvas.removeEventListener( `contextmenu`, preventMenu )
      canvas.removeEventListener( `click`, handleClick )
      canvas.style.cursor = ``
      canvas.title = ``
      ctx.clearRect( 0, 0, canvas.width, canvas.height )
    },
  }
}
