import { seeded } from "@lib/core/functions"
import { BLOCK_SIZE, countBlocks, createBlockGrid, FLUSH_PAD, type Point } from "@fet/cellShapes"
import type { FrameClearance } from "@/layouts/AppLayout/frameClearance"

/** A box in px from the band's top left */
type Rect = { left: number, top: number, right: number, bottom: number }

/** What the band must keep clear of, in px from its top left: the frame, and the title in its pocket (null when the title lies below the band) */
export type BandClearance = FrameClearance & { title: null | Rect }

const SEED = 5

/** The room the left edge keeps around the full logo, in px */
const BRAND_CLEARANCE = 14

/** How far the ground's top lies above the band's bottom, below its deepest cut (a block), in px */
const GROUND_MARGIN = 30

/**
 * The band: a low hole in the void, cut in the home hero's blocks. It runs flush past the window's top and right (and on
 * narrow screens its left); on wide screens its left edge steps around the logo's corner, then down past a straight pocket of
 * void bitten from its bottom left for the title. Along the bottom the void rises into the ground by a block in long, calm
 * runs. A few lone blocks crumble off its left edge, never near the logo or the title
 */
export function createBandShape( width:number, height:number, clearance:BandClearance ) {
  const random = seeded( SEED )
  const grid = createBlockGrid( width, height )
  const isFlushLeft = !clearance.rail
  const { title } = clearance

  // Around the full logo the void steps in diagonally: a block wider above its last row, its width on it, a block less below
  // (that row is straight too, so the pocket's bottom never crumbles out past the logo)
  const brandMin = countBlocks( clearance.brandRight + BRAND_CLEARANCE )
  const brandLastRow = Math.floor( (clearance.brandBottom - 1) / BLOCK_SIZE )
  const titleRows = title ? { from:Math.floor( title.top / BLOCK_SIZE ), to:Math.ceil( title.bottom / BLOCK_SIZE ) - 1 } : null
  const left = Array.from( { length:grid.rows }, () => 0 )

  // The left edge: around the logo and the title, elsewhere a block in or out on every row, never three rows in one straight line
  for (let row = 0;  row < grid.rows;  row++) {
    const isBesideBrand = row <= brandLastRow
    const isBelowBrand = row === brandLastRow + 1
    const isBesideTitle = Boolean( titleRows && row >= titleRows.from )
    const isNearTitle = Boolean( titleRows && row >= titleRows.from - 1 && row <= titleRows.to + 1 )
    const isStraight = isBesideBrand || isBelowBrand || isBesideTitle || isNearTitle
    const base = isBesideBrand ? brandMin + Math.max( 0, brandLastRow - 1 - row )
      : isBelowBrand ? brandMin - 1
        : isBesideTitle ? countBlocks( title!.right )
          : isNearTitle ? 1 : 0
    let value = Math.max( 0, base + (isStraight ? 0 : [ 0, 0, 1 ][ Math.floor( random() * 3 ) ]!) )

    if (row >= 2 && value === left[ row - 1 ] && value === left[ row - 2 ] && !isStraight) value += 1

    left[ row ] = value
    for (let x = 0;  x < value;  x++) grid.set( x, row, false )

    if (!isStraight && random() < 0.2) grid.set( value + 1, row, false )
  }

  // Below, the void rises into the ground by a block in long, calm runs, every other run at the full depth
  const cut = Array.from( { length:grid.cols }, () => 0 )

  let depth = 1

  for (let start = (left.at( -1 ) ?? 0) + 1;  start < grid.cols;) {
    const run = 4 + Math.floor( random() * 6 )

    for (let x = start;  x < Math.min( grid.cols, start + run );  x++) cut[ x ] = depth

    start += run
    depth = 1 - depth
  }

  cut.forEach( (depth, x) => {
    for (let y = grid.rows - depth;  y < grid.rows;  y++) grid.set( x, y, false )
  } )

  // Beside the rail the band starts at the window's left; on narrow screens it runs on past it too
  const isInside = (x:number, y:number) => !(x < 0 && !isFlushLeft) && grid.isInside( x, y )

  return {
    isInside,
    /** The ground's top, in px: above the deepest cut of the bottom edge */
    groundTop: grid.rows * BLOCK_SIZE - BLOCK_SIZE - GROUND_MARGIN,
    /** Where the title's pocket ends on the right, in px (0 without one) */
    titleRight: title ? countBlocks( title.right ) * BLOCK_SIZE : 0,
    from: { x:isFlushLeft ? -FLUSH_PAD : 0, y:-FLUSH_PAD } satisfies Point,
    to: { x:grid.cols + FLUSH_PAD, y:grid.rows } satisfies Point,
  }
}

export type BandShape = ReturnType<typeof createBandShape>
