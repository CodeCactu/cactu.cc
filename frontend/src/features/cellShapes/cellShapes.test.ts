import test, { describe } from "node:test"
import assert from "node:assert"
import { createCellsPath, createRoundedPath, traceCells } from "."

const isInSquare = (x:number, y:number) => x >= 0 && x < 2 && y >= 0 && y < 2
const isInRing = (x:number, y:number) => x >= 0 && x < 3 && y >= 0 && y < 3 && !(x === 1 && y === 1)
const bounds = { from:{ x:-1, y:-1 }, to:{ x:4, y:4 } }

describe( `traceCells`, () => {
  test( `traces a square as its four corners, clockwise`, () => {
    assert.deepEqual( traceCells( isInSquare, bounds.from, bounds.to ), [ [ { x:0, y:0 }, { x:2, y:0 }, { x:2, y:2 }, { x:0, y:2 } ] ] )
  } )

  test( `traces a hole as a second, smaller loop`, () => {
    const [ outline, hole ] = traceCells( isInRing, bounds.from, bounds.to )

    assert.equal( outline?.length, 4 )
    assert.deepEqual( hole?.toSorted( (a, b) => a.x - b.x || a.y - b.y ), [ { x:1, y:1 }, { x:1, y:2 }, { x:2, y:1 }, { x:2, y:2 } ] )
  } )

  test( `ignores cells outside the bounds`, () => assert.deepEqual( traceCells( isInSquare, { x:5, y:5 }, { x:8, y:8 } ), [] ) )
} )

describe( `createRoundedPath`, () => {
  const curve = { convex:4, concave:2, roundness:0.5 }

  test( `rounds every corner, shrinking radii that do not fit their side`, () => {
    const path = createRoundedPath( [ { x:0, y:0 }, { x:10, y:0 }, { x:10, y:4 }, { x:0, y:4 } ], curve )
    assert.equal( path, `M0 2C0 1 1 0 2 0L8 0C9 0 10 1 10 2L10 2C10 3 9 4 8 4L2 4C1 4 0 3 0 2Z` )
  } )

  test( `draws nothing for fewer than three points`, () => assert.equal( createRoundedPath( [ { x:0, y:0 }, { x:1, y:0 } ], curve ), `` ) )
} )

describe( `createCellsPath`, () => {
  test( `scales cells to px and moves them by the offset`, () => {
    const path = createCellsPath( isInSquare, bounds.from, bounds.to, 10, { convex:0, concave:0, roundness:0.5 }, { x:5, y:0 } )
    assert.equal( path, `M-5 0C-5 0 -5 0 -5 0L15 0C15 0 15 0 15 0L15 20C15 20 15 20 15 20L-5 20C-5 20 -5 20 -5 20Z` )
  } )
} )
