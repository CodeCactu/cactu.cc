import { createCellsPath, type Curve, type IsInside, type Point } from "./outline"

/** A shape cut in blocks: which blocks are inside, and the range its outline is traced in (FLUSH_PAD past a flush side) */
export type BlockShape = { isInside: IsInside, from: Point, to: Point }

/** A side of a block grid */
export type Side = `top` | `right` | `bottom` | `left`

/** The size of one block the app's holes in the void are cut in (the old site's squares), in CSS px */
export const BLOCK_SIZE = 36

/** Blocks added around a flush side, so its outline runs outside the element's box and never shows */
export const FLUSH_PAD = 2

/** The holes' corners, like the cactu letters' seen from the void: the void's outer corners are wide, the world's tight */
export const HOLE_CURVE:Curve = { convex:6, concave:14, roundness:0.62 }

/** How deep the void bites into a side, in blocks, by how often */
const BITE_DEPTHS = [ 0, 0, 1, 1, 1, 2 ]

/**
 * A grid of blocks over an element of `width` × `height` px, every block inside at first: a page cuts its hole by setting
 * blocks outside. `isInside` reads it with the top and the sides running on past the grid's edges, so a hole flush with them
 * shows no outline there; the bottom ends with the grid
 */
export function createBlockGrid( width:number, height:number ) {
  const cols = Math.ceil( width / BLOCK_SIZE )
  const rows = Math.floor( height / BLOCK_SIZE )
  const blocks = Array.from( { length:rows }, () => Array.from( { length:cols }, () => true ) )

  const set = (x:number, y:number, isInside:boolean) => {
    if (x >= 0 && y >= 0 && x < cols && y < rows) blocks[ y ]![ x ] = isInside
  }

  const isInside = (x:number, y:number) => y < rows && (blocks[ Math.max( 0, y ) ]?.[ Math.min( Math.max( 0, x ), cols - 1 ) ] ?? false)

  return { cols, rows, set, isInside }
}

export type BlockGrid = ReturnType<typeof createBlockGrid>

/** How many blocks cover `px` (a block partly covered counts) */
export function countBlocks( px:number ) {
  return Math.ceil( px / BLOCK_SIZE )
}

/**
 * The void biting into a side of the grid by a block or two in short runs, each at another depth than the one before, so the
 * edge never runs straight for long, and a lone hole of void a block further in here and there. The first `keep` blocks along
 * the side (from its top or left end) stay whole. Returns how deep it bit at each block along the side
 */
export function biteEdge( grid:BlockGrid, side:Side, random:() => number, keep = 0 ) {
  const length = side === `top` || side === `bottom` ? grid.cols : grid.rows
  const depths = Array.from( { length }, () => 0 )
  const cut = (along:number, depth:number) => grid.set( ...findBlock( grid, side, along, depth ), false )

  for (let start = 0, previousDepth = 0;  start < length;) {
    const run = 1 + Math.floor( random() * 3 )
    let depth = BITE_DEPTHS[ Math.floor( random() * BITE_DEPTHS.length ) ]!

    if (depth === previousDepth) depth = (depth + 1 + Math.floor( random() * 2 )) % 3
    for (let along = start;  along < Math.min( length, start + run );  along++) depths[ along ] = along < keep ? 0 : depth

    previousDepth = depth
    start += run
  }

  for (let along = 0;  along < length;  along++) {
    for (let depth = 0;  depth < depths[ along ]!;  depth++) cut( along, depth )
    if (along >= keep && random() < 0.15) cut( along, depths[ along ]! + 1 )
  }

  return depths
}

/** The outline of a hole of the shape, in px */
export function createHolePath( shape:BlockShape ) {
  return createCellsPath( shape.isInside, shape.from, shape.to, BLOCK_SIZE, HOLE_CURVE )
}

/** A CSS length rounded down to whole blocks, so an element cut in blocks ends on its own grid */
export function roundDownToBlocks( length:string ) {
  return `round( down, ${length}, ${BLOCK_SIZE}px )`
}

/** The block `depth` blocks in from `side`, `along` blocks from its top or left end */
function findBlock( grid:BlockGrid, side:Side, along:number, depth:number ): [x:number, y:number] {
  if (side === `top`) return [ along, depth ]
  if (side === `bottom`) return [ along, grid.rows - 1 - depth ]
  if (side === `left`) return [ depth, along ]

  return [ grid.cols - 1 - depth, along ]
}
