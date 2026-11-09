import test, { describe } from "node:test"
import assert from "node:assert"
import { seeded, shuffle } from "./random"

describe( `seeded`, () => {
  test( `gives the same numbers for the same seed`, () => {
    const [ first, second ] = [ seeded( 11 ), seeded( 11 ) ]
    assert.deepEqual( [ first(), first(), first() ], [ second(), second(), second() ] )
  } )

  test( `stays between 0 and 1`, () => {
    const random = seeded( 7 )
    assert.ok( Array.from( { length:100 }, random ).every( value => value >= 0 && value < 1 ) )
  } )
} )

describe( `shuffle`, () => {
  test( `keeps every item and leaves the list as it was`, () => {
    const list = [ 1, 2, 3, 4, 5 ]
    const shuffled = shuffle( list, seeded( 3 ) )

    assert.deepEqual( shuffled.toSorted(), list )
    assert.deepEqual( list, [ 1, 2, 3, 4, 5 ] )
  } )
} )
