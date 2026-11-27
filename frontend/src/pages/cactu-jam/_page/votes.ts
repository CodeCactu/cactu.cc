import type { CactuJamUserVotes, GameId } from "@fet/backends/cactu"

/*
  The rules of the vote, the same as on the old site: every game once in the source list and at most once in every category;
  in a category's row the games further right are rated higher. The vote is valid once every game sits in every category
*/

/** The votes as the backend keeps them: category → tier (`t<rating>`) → game ids, lowest rated first */
export type Votes = CactuJamUserVotes

/** A category's tier as the votes key it */
export function getTierKey( rating:number ) {
  return `t${rating}`
}

/** The game's rating in the category, or null when it is not rated there */
export function findRating( votes:Votes, categoryId:string, gameId:GameId ) {
  const entry = Object.entries( votes[ categoryId ] ?? {} ).find( ([ , gameIds ]) => gameIds.includes( gameId ) )
  return entry ? Number( entry[ 0 ].slice( 1 ) ) : null
}

/** The game's rating in the category and its place in that rating's row, counted from the highest rated (1), or null when it is not rated there */
export function findTierPlace( votes:Votes, categoryId:string, gameId:GameId ) {
  for (const [ tier, gameIds ] of Object.entries( votes[ categoryId ] ?? {} )) {
    const index = gameIds.indexOf( gameId )
    if (index === -1 || !/^t\d+$/.test( tier )) continue

    return { rating:Number( tier.slice( 1 ) ), place:gameIds.length - index, count:gameIds.length }
  }

  return null
}

/**
 * The votes with the game put into the category's tier before the game `beforeId` (at the tier's end with null), or, with
 * `rating` null, taken out of the category. Wherever it was in the category before, it is not anymore
 */
export function placeGame( votes:Votes, gameId:GameId, categoryId:string, rating:null | number, beforeId:null | GameId = null ): Votes {
  const category = Object.fromEntries( Object.entries( votes[ categoryId ] ?? {} ).map( ([ tier, gameIds ]) => [ tier, gameIds.filter( id => id !== gameId ) ] ) )
  if (rating === null) return { ...votes, [ categoryId ]:category }

  const tier = getTierKey( rating )
  const gameIds = category[ tier ] ?? []
  const index = beforeId === null ? -1 : gameIds.indexOf( beforeId )

  category[ tier ] = index === -1 ? [ ...gameIds, gameId ] : gameIds.toSpliced( index, 0, gameId )

  return { ...votes, [ categoryId ]:category }
}

/**
 * How far the vote is, counting only the games of the list: in every category, for every game (the categories it is rated in),
 * and in all
 */
export function measureProgress( votes:Votes, categoryIds:string[], gameIds:GameId[] ) {
  const known = new Set( gameIds )
  const rated = Object.fromEntries( categoryIds.map( categoryId => [ categoryId, new Set( Object.values( votes[ categoryId ] ?? {} ).flat().filter( id => known.has( id ) ) ) ] ) )

  const byCategory = Object.fromEntries( categoryIds.map( categoryId => [ categoryId, rated[ categoryId ]!.size ] ) )
  const byGame = Object.fromEntries( gameIds.map( gameId => [ gameId, categoryIds.filter( categoryId => rated[ categoryId ]!.has( gameId ) ) ] ) )
  const doneCategories = categoryIds.filter( categoryId => byCategory[ categoryId ] === gameIds.length ).length

  const total = gameIds.length * categoryIds.length
  const placed = Object.values( byCategory ).reduce( (sum, count) => sum + count, 0 )

  return { byCategory, byGame, placed, total, missing:total - placed, doneCategories, missingCategories:categoryIds.length - doneCategories }
}

export type Progress = ReturnType<typeof measureProgress>
