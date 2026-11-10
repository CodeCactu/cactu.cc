/** A point on the screen, in CSS px */
export type Point = { x: number, y: number }

/** What a press picked up: the caller's own data about it, and the element its ghost copies */
export type Picked<Item> = { item: Item, picture: HTMLElement }

/**
 * Where the ghost goes once the drag ends: onto `element` (with `isFading`, shrinking and fading away on its way there), or,
 * with null, nowhere: it fades out where it is
 */
export type Landing = null | { element: HTMLElement, isFading?: boolean }

/**
 * The caller's rules, as callbacks: the engine knows nothing about what is dragged or where it may go.
 * - `pick`: what a press on `target` picks up, or null where nothing can be picked up.
 * - `canStart`: whether a move this far from the press starts the drag; otherwise the press is let go (e.g. it is a scroll).
 * - `onStart`, `onMove`: the drag began; the pointer moved, or the page scrolled under it (`under` is what lies there).
 * - `onEnd`: the drag ended, dropped or cancelled (Escape, a lost pointer); returns where the ghost lands, after the caller
 *   has rendered the result.
 * - `classes`: the ghost's look, the ghost while it lands, and the target it lands on while the ghost is on its way.
 */
export type DragOptions<Item> = {
  pick: (target:Element) => null | Picked<Item>
  canStart?: (item:Item, distance:Point) => boolean
  onStart?: (item:Item) => void
  onMove: (item:Item, under:null | Element, pointer:Point) => void
  onEnd: (item:Item, isDropped:boolean) => Landing | Promise<Landing>
  classes?: { ghost?: string, landing?: string, landed?: string }
}

type Press<Item> = { picked: Picked<Item>, pointerId: number, start: Point }
type Drag<Item> = { item: Item, pointerId: number, pointer: Point, offset: Point, ghost: HTMLElement, scrollFrame: number }

/** How far the pointer moves before a press becomes a drag, in px */
const START_DISTANCE = 6

const LANDING_MS = 240
const LANDING_EASING = `cubic-bezier( 0.2, 0.8, 0.2, 1 )`

/**
 * Dragging this close to the window's top or bottom edge (px) scrolls the page, up to `speed` px a second at the very edge,
 * whatever the screen's frame rate; a frame counts for at most `maxFrameMs` (after a stall the page doesn't jump)
 */
const AUTOSCROLL = { edge:90, speed:1100, maxFrameMs:50 }

/**
 * Pointer dragging inside `root`: a press past a few px picks the item up, a copy of its picture (the ghost) follows the
 * pointer, the page scrolls near the window's edges, Escape cancels, and the click that ends a drag never reaches the page.
 * Works with mouse, pen and touch (the caller sets `touch-action` on its items). Returns `destroy`
 */
export function createDragDrop<Item>( root:HTMLElement, options:DragOptions<Item> ) {
  let press:null | Press<Item> = null
  let drag:null | Drag<Item> = null
  let isClickSuppressed = false

  const move = (pointer:Point) => {
    if (!drag) return

    drag.pointer = pointer
    drag.ghost.style.translate = `${pointer.x - drag.offset.x}px ${pointer.y - drag.offset.y}px`

    options.onMove( drag.item, document.elementFromPoint( pointer.x, pointer.y ), pointer )
  }

  // Near the window's top or bottom edge the page scrolls, faster the closer the pointer is, by the time since the last
  // frame, and what lies under the pointer is checked again
  const scroll = (time:number, previousTime:number) => {
    if (!drag) return

    const { y } = drag.pointer
    const towardsTop = AUTOSCROLL.edge - y
    const towardsBottom = y - (innerHeight - AUTOSCROLL.edge)
    const speed = towardsTop > 0 ? -towardsTop / AUTOSCROLL.edge : towardsBottom > 0 ? towardsBottom / AUTOSCROLL.edge : 0
    const seconds = Math.min( AUTOSCROLL.maxFrameMs, time - previousTime ) / 1000

    // Instant: a page with `scroll-behavior: smooth` would start a smooth scroll every frame, each one cancelling the last,
    // so the page would barely move
    if (speed) {
      scrollBy({ top:speed * AUTOSCROLL.speed * seconds, behavior:`instant` })
      move( drag.pointer )
    }

    drag.scrollFrame = requestAnimationFrame( nextTime => scroll( nextTime, time ) )
  }

  const start = (event:PointerEvent, { picked, start:pressedAt }:Press<Item>) => {
    const rect = picked.picture.getBoundingClientRect()
    const ghost = createGhost( picked.picture, rect, options.classes?.ghost )
    const pointer = { x:event.clientX, y:event.clientY }

    drag = { item:picked.item, pointerId:event.pointerId, pointer, offset:measureGrip( rect, pressedAt ), ghost, scrollFrame:0 }
    press = null

    setDraggingCursor( true )
    document.documentElement.setPointerCapture( event.pointerId )
    options.onStart?.( drag.item )
    move( pointer )
    drag.scrollFrame = requestAnimationFrame( time => scroll( time, time ) )
  }

  const end = async(isDropped:boolean) => {
    if (!drag) return

    const { item, ghost, scrollFrame, pointerId } = drag

    drag = null
    cancelAnimationFrame( scrollFrame )
    setDraggingCursor( false )
    if (document.documentElement.hasPointerCapture( pointerId )) document.documentElement.releasePointerCapture( pointerId )

    // The click that follows the release must not open what the drag started on
    isClickSuppressed = true
    setTimeout( () => isClickSuppressed = false, 0 )

    land( ghost, await options.onEnd( item, isDropped ), options.classes )
  }

  const onPointerDown = (event:PointerEvent) => {
    if (event.button !== 0 || drag || !(event.target instanceof Element)) return

    const picked = options.pick( event.target )
    if (!picked) return

    press = { picked, pointerId:event.pointerId, start:{ x:event.clientX, y:event.clientY } }
  }

  const onPointerMove = (event:PointerEvent) => {
    if (drag?.pointerId === event.pointerId) return move({ x:event.clientX, y:event.clientY })
    if (!press || press.pointerId !== event.pointerId) return

    const distance = { x:event.clientX - press.start.x, y:event.clientY - press.start.y }
    if (Math.hypot( distance.x, distance.y ) < START_DISTANCE) return

    if (options.canStart && !options.canStart( press.picked.item, distance )) press = null
    else start( event, press )
  }

  const onPointerUp = (event:PointerEvent) => {
    if (drag?.pointerId === event.pointerId) return end( true )
    press = null
  }

  const onPointerCancel = () => {
    press = null
    end( false )
  }

  // Escape cancels the drag; it is marked handled, so the page does not act on it too
  const onKeyDown = (event:KeyboardEvent) => {
    if (event.key !== `Escape` || !drag) return

    event.preventDefault()
    end( false )
  }

  const onClick = (event:MouseEvent) => {
    if (!isClickSuppressed) return

    event.stopPropagation()
    event.preventDefault()
  }

  // The browser's own drag of an image would take the pointer away
  const onDragStart = (event:DragEvent) => event.preventDefault()

  root.addEventListener( `pointerdown`, onPointerDown )
  root.addEventListener( `dragstart`, onDragStart )
  document.addEventListener( `pointermove`, onPointerMove )
  document.addEventListener( `pointerup`, onPointerUp )
  document.addEventListener( `pointercancel`, onPointerCancel )
  document.addEventListener( `keydown`, onKeyDown )
  document.addEventListener( `click`, onClick, true )

  return {
    destroy() {
      root.removeEventListener( `pointerdown`, onPointerDown )
      root.removeEventListener( `dragstart`, onDragStart )
      document.removeEventListener( `pointermove`, onPointerMove )
      document.removeEventListener( `pointerup`, onPointerUp )
      document.removeEventListener( `pointercancel`, onPointerCancel )
      document.removeEventListener( `keydown`, onKeyDown )
      document.removeEventListener( `click`, onClick, true )

      if (!drag) return

      cancelAnimationFrame( drag.scrollFrame )
      drag.ghost.remove()
      setDraggingCursor( false )
      drag = null
    },
  }
}

/**
 * Where the ghost hangs from the pointer: pressed on the picture, by the point that was pressed; pressed elsewhere on the item
 * (its name, its pills), by the picture's middle, so the ghost is under the pointer, not far beside it
 */
function measureGrip( rect:DOMRect, pressedAt:Point ): Point {
  const isOnPicture = pressedAt.x >= rect.left && pressedAt.x <= rect.right && pressedAt.y >= rect.top && pressedAt.y <= rect.bottom
  if (!isOnPicture) return { x:rect.width / 2, y:rect.height / 2 }

  return { x:pressedAt.x - rect.left, y:pressedAt.y - rect.top }
}

/** A copy of the picture, as large as it, lying over the page at its place; it never catches the pointer */
function createGhost( picture:HTMLElement, rect:DOMRect, className = `` ) {
  const ghost = document.createElement( `div` )
  const copy = picture.cloneNode( true ) as HTMLElement

  copy.style.width = `100%`
  copy.style.height = `100%`
  copy.style.margin = `0`

  ghost.className = className
  Object.assign( ghost.style, { position:`fixed`, left:`0`, top:`0`, zIndex:`1000`, width:`${rect.width}px`, height:`${rect.height}px`, pointerEvents:`none` } )
  ghost.setAttribute( `aria-hidden`, `true` )
  ghost.append( copy )
  document.body.append( ghost )

  return ghost
}

/** The ghost flies onto where it landed (or shrinks away into it, or fades where it is) and disappears */
async function land( ghost:HTMLElement, landing:Landing, classes:DragOptions<unknown>[`classes`] = {} ) {
  const target = landing?.element.isConnected ? landing.element : null
  const to = target?.getBoundingClientRect()
  const duration = matchMedia( `(prefers-reduced-motion: reduce)` ).matches ? 0 : LANDING_MS

  // A target the ghost lands on (not one it fades into) hides until the ghost is there, so it never shows twice
  const landed = target && !landing?.isFading ? classes.landed : undefined

  if (classes.landing) ghost.classList.add( classes.landing )
  if (target && landed) target.classList.add( landed )

  // One keyframe: the ghost goes from wherever it is now
  const keyframes = to
    ? [ { translate:`${to.left}px ${to.top}px`, width:`${to.width}px`, height:`${to.height}px`, scale:landing?.isFading ? 0.6 : 1, opacity:landing?.isFading ? 0 : 1 } ]
    : [ { opacity:0 } ]

  await ghost.animate( keyframes, { duration, easing:LANDING_EASING, fill:`forwards` } ).finished.catch( () => undefined )

  ghost.remove()
  if (target && landed) target.classList.remove( landed )
}

/** While dragging, the pointer is a closed hand everywhere and no text gets selected */
function setDraggingCursor( isDragging:boolean ) {
  const { style } = document.documentElement

  style.cursor = isDragging ? `grabbing` : ``
  style.userSelect = isDragging ? `none` : ``
}
