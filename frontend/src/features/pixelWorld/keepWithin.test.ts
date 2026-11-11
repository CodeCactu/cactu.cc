import test, { describe } from "node:test"
import assert from "node:assert"
import { keepWithin } from "./keepWithin"
import type { WorldCharacter } from "./types"

const WALKER:WorldCharacter = { sheet:{ width:16, height:16, source:`` }, startX:0.1, walkRange:[ 0.05, 0.9 ] }

describe( `keepWithin`, () => {
  test( `moves the start into the visible part`,               () => assert.equal( keepWithin( WALKER, 0.3, 1 ).startX, 0.3 ) )
  test( `keeps room before the visible part's end`,            () => assert.equal( keepWithin( { ...WALKER, startX:0.99 }, 0, 0.8 ).startX, 0.74 ) )
  test( `cuts the walk to the visible part`,                   () => assert.deepEqual( keepWithin( WALKER, 0.3, 0.7 ).walkRange, [ 0.3, 0.7 ] ) )
  test( `leaves a walk inside the visible part alone`,         () => assert.deepEqual( keepWithin( WALKER, 0, 1 ).walkRange, [ 0.05, 0.9 ] ) )
  test( `keeps a short walk when the old one is out of sight`, () => assert.deepEqual( keepWithin( { ...WALKER, walkRange:[ 0, 0.2 ] }, 0.5, 1 ).walkRange, [ 0.5, 0.55 ] ) )
  test( `a standing character gets no walk`,                   () => assert.equal( keepWithin( { ...WALKER, walkRange:undefined }, 0.5, 1 ).walkRange, undefined ) )
} )
