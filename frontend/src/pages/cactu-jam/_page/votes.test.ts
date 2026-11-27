import test, { describe } from "node:test"
import assert from "node:assert"
import { findRating, findTierPlace, measureProgress, placeGame, type Votes } from "./votes"
import type { GameId } from "@fet/backends/cactu"

const [ a, b, c, d, gone ] = [ `a`, `b`, `c`, `d`, `gone` ] as GameId[]

const VOTES:Votes = { theme:{ t2:[ a, b ], t0:[ c ] } }

describe( `votes`, () => {
  test( `findRating reads the game's tier`,            () => assert.deepEqual( [ a, c, d ].map( id => findRating( VOTES, `theme`, id ) ), [ 2, 0, null ] ) )
  test( `findTierPlace counts from the highest rated`, () => assert.deepEqual( [ a, b, d ].map( id => findTierPlace( VOTES, `theme`, id ) ), [ { rating:2, place:2, count:2 }, { rating:2, place:1, count:2 }, null ] ) )
  test( `placeGame puts a new game at the tier's end`, () => assert.deepEqual( placeGame( VOTES, d, `theme`, 2 ).theme!.t2, [ a, b, d ] ) )
  test( `placeGame puts a game before another`,        () => assert.deepEqual( placeGame( VOTES, d, `theme`, 2, b ).theme!.t2, [ a, d, b ] ) )
  test( `placeGame moves a game within its category`,  () => assert.deepEqual( placeGame( VOTES, c, `theme`, 2, a ).theme, { t2:[ c, a, b ], t0:[] } ) )
  test( `placeGame reorders a game within its tier`,   () => assert.deepEqual( placeGame( VOTES, b, `theme`, 2, a ).theme!.t2, [ b, a ] ) )
  test( `placeGame with no rating takes the game out`, () => assert.deepEqual( placeGame( VOTES, a, `theme`, null ).theme, { t2:[ b ], t0:[ c ] } ) )
  test( `placeGame starts a category without votes`,   () => assert.deepEqual( placeGame( VOTES, a, `bonus`, 1 ).bonus, { t1:[ a ] } ) )
  test( `placeGame leaves the votes it was given alone`, () => {
    placeGame( VOTES, a, `theme`, null )
    assert.deepEqual( VOTES.theme!.t2, [ a, b ] )
  } )

  test( `measureProgress counts only the list's games`, () => {
    const progress = measureProgress( { theme:{ t1:[ a, gone ] }, bonus:{ t0:[ a, b ] } }, [ `theme`, `bonus` ], [ a, b ] )

    assert.deepEqual( progress.byCategory, { theme:1, bonus:2 } )
    assert.deepEqual( progress.byGame, { a:[ `theme`, `bonus` ], b:[ `bonus` ] } )
    assert.deepEqual( [ progress.placed, progress.total, progress.missing, progress.doneCategories, progress.missingCategories ], [ 3, 4, 1, 1, 1 ] )
  } )
} )
