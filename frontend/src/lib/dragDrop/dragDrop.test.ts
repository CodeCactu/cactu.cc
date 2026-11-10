import test, { describe } from "node:test"
import assert from "node:assert"
import { findSlotIndex, type Box } from "."

/** Two rows of 64 px items with 10 px between them: three in the first, one in the second */
const ROWS:Box[] = [
  { left:0,   top:0,  right:64,  bottom:64 },
  { left:74,  top:0,  right:138, bottom:64 },
  { left:148, top:0,  right:212, bottom:64 },
  { left:0,   top:74, right:64,  bottom:138 },
]

describe( `findSlotIndex`, () => {
  test( `with no items the slot is the first place`,       () => assert.equal( findSlotIndex( [], { x:10, y:10 } ), 0 ) )
  test( `left of an item's middle goes before it`,         () => assert.equal( findSlotIndex( ROWS, { x:100, y:30 } ), 1 ) )
  test( `right of an item's middle goes after it`,         () => assert.equal( findSlotIndex( ROWS, { x:120, y:30 } ), 2 ) )
  test( `past a row's last item goes before the next row`, () => assert.equal( findSlotIndex( ROWS, { x:400, y:30 } ), 3 ) )
  test( `above a row goes before its first item`,          () => assert.equal( findSlotIndex( ROWS, { x:400, y:-5 } ), 0 ) )
  test( `past the last item goes to the end`,              () => assert.equal( findSlotIndex( ROWS, { x:100, y:100 } ), 4 ) )
} )
