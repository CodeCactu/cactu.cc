import { seeded } from "@lib/core/functions"
import { biteEdge, BLOCK_SIZE, createBlockGrid, interpolateCurve, FLUSH_PAD, countBlocks, type BlockGrid, type Point } from "@fet/cellShapes"
import type { FrameClearance } from "@/layouts/AppLayout/frameClearance"

/** What the hero must keep clear of, in px from its top left: the frame, and the character list's left side (null on narrow screens) */
export type HeroClearance = FrameClearance & { panelLeft: null | number }

/** How far above the hero's bottom the navigation starts (index.astro places it there in CSS, from --hero-height) */
export const NAV_BOTTOM = 28

const SEED = 11

/**
 * The hero: a hole in the void, cut in blocks, with the shown character's world inside. Its left edge is a keyhole of void
 * around the rail's signet and navigation, on the right it runs on under the character list's column (which is cut to the
 * same blocks), and from below the void bites into its ground. On narrow screens the logo lies over its top left, and the void
 * comes down around it
 */
export function createHeroShape( width:number, height:number, clearance:HeroClearance ) {
  const random = seeded( SEED )
  const grid = createBlockGrid( width, height )

  // Beside the round corner into the bottom edge, the ground stays whole
  const left = clearance.rail ? cutLeftEdge( grid, clearance, clearance.rail, height, random ) : Array.from( { length:grid.rows }, () => 0 )
  const cut = biteEdge( grid, `bottom`, random, clearance.rail ? (left.at( -1 ) ?? 0) + 3 : 0 )

  if (!clearance.rail) cutAroundLogo( grid, clearance )

  // Beside the rail the hole starts at the window's left; on narrow screens it runs on past it too
  const isInside = (x:number, y:number) => !(x < 0 && clearance.rail) && grid.isInside( x, y )

  return {
    rows: grid.rows,
    isInside,
    isBeside: Boolean( clearance.rail ),
    /** Where the scene stops showing on the right, in px: the character list's left side */
    sceneRight: clearance.panelLeft ?? width,
    /** Per row, how many blocks the void covers on the left */
    left,
    /** Per column, how many blocks the void bites from the bottom */
    cut,
    from: { x:clearance.rail ? 0 : -FLUSH_PAD, y:-FLUSH_PAD } satisfies Point,
    to: { x:grid.cols + FLUSH_PAD, y:grid.rows } satisfies Point,
  }
}

export type HeroShape = ReturnType<typeof createHeroShape>

/**
 * The left edge, cut in blocks around one smooth curve: from wide at the top right it runs diagonally past the full logo
 * down to its narrowest beside the signet, stays narrow down to about three blocks above the navigation, rises in a short
 * diagonal into the navigation's corner (there rows only step in, so the world keeps that room), slopes out past the
 * navigation and sweeps wide into the bottom edge. Every row steps a block in or out around the curve, at most two blocks
 * from the row above and never three rows in one straight line; the rail's things are always kept clear. Next to the edge,
 * lone blocks: holes of void in the world and pieces of the world in the void
 */
function cutLeftEdge( grid:BlockGrid, clearance:HeroClearance, rail:NonNullable<FrameClearance[`rail`]>, height:number, random:() => number ) {
  const block = BLOCK_SIZE
  const blockRows = grid.rows

  const navTop = height - NAV_BOTTOM - rail.navHeight
  const signetMin = countBlocks( rail.signetRight + 10 )
  const navRow = Math.floor( navTop / block )
  const navMin = countBlocks( rail.navRight + 12 )

  // Around the full logo the void steps in diagonally: a block wider above its last row, its width on it, a block less below
  const brandMin = countBlocks( clearance.brandRight + 14 )
  const brandLastRow = Math.floor( (clearance.brandBottom - 1) / block )
  const getLogoClearance = (row:number) => row < brandLastRow ? brandMin + Math.max( 0, brandLastRow - 1 - row ) : row === brandLastRow ? brandMin : row === brandLastRow + 1 ? brandMin - 1 : 0
  const getMinLeft = (row:number) => row >= navRow - 1 ? navMin : Math.max( signetMin, getLogoClearance( row ) )

  const neckY = Math.max( clearance.brandBottom + 120, navTop - 200 )
  const neckEndY = Math.max( neckY + 36, navTop - 110 )
  const riseY = Math.max( neckEndY + 30, navTop - 40 )
  const profile:[y:number, x:number][] = [
    [ 0, clearance.brandRight + 95 ],
    [ clearance.brandBottom + 20, clearance.brandRight - 50 ],
    [ neckY, rail.signetRight + 15 ],
    [ neckEndY, rail.signetRight + 19 ],
    [ riseY, (rail.signetRight + rail.navRight) / 2 + 30 ],
    [ navTop, rail.navRight + 30 ],
    [ height, rail.navRight + 175 ],
  ]

  // The corner into the bottom edge: a quarter circle of this many blocks, drawn in steps
  const corner = 5
  const left = Array.from( { length:blockRows }, () => 0 )

  for (let row = 0;  row < blockRows;  row++) {
    const middle = (row + 0.5) * block
    const curve = interpolateCurve( profile, middle ) / block
    const fromBottom = blockRows - row - 0.5
    const rounding = fromBottom >= corner ? 0 : Math.round( corner - Math.sqrt( corner ** 2 - (corner - fromBottom) ** 2 ) )
    const isOnRise = middle > neckY && middle < navTop
    const shifts = isOnRise ? [ -1, 0, 0 ] : [ -1, 0, 0, 1 ]
    const shift = shifts[ Math.floor( random() * shifts.length ) ]!
    const previous = left[ row - 1 ] ?? Math.round( curve )
    let value = Math.max( getMinLeft( row ), Math.min( previous + 2, Math.max( previous - 2, Math.round( curve ) + shift ) ) ) + rounding

    if (row >= 2 && value === left[ row - 1 ] && value === left[ row - 2 ]) value += value > getMinLeft( row ) && random() < 0.5 ? -1 : 1

    left[ row ] = value
    for (let x = 0;  x < value;  x++) grid.set( x, row, false )

    if (random() < 0.2) grid.set( value + 1, row, false )
    if (value - 2 >= getMinLeft( row ) && random() < 0.15) grid.set( value - 2, row, true )
  }

  return left
}

/**
 * On narrow screens the void comes down over the hero's top around the logo: under it a block or so below the logo, stepping a
 * block up and down every two blocks; beyond it only two blocks deep, so the world reaches up beside the logo
 */
function cutAroundLogo( grid:BlockGrid, clearance:HeroClearance ) {
  const blockCols = grid.cols
  const underBrand = countBlocks( clearance.brandRight + 6 )
  const deep = countBlocks( clearance.brandBottom + 8 )

  // Under the logo the depth steps every two blocks; beyond it one run reaches the right end
  for (let start = 0, run = 0;  start < blockCols;  start += run) {
    const step = Math.floor( start / 2 ) % 2 === 0 ? 1 : 0

    run = start < underBrand ? 2 : blockCols

    for (let x = start;  x < Math.min( blockCols, start + run );  x++) {
      const depth = x < underBrand ? deep + step : 2
      for (let y = 0;  y < depth;  y++) grid.set( x, y, false )
    }
  }
}
