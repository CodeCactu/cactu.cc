import { createTranslator } from "@fet/translation"
import { getTierKey } from "./votes"
import translation from "./_translation"
import type { CactuJamCategory } from "@fet/backends/cactu"

/** A voting category with its texts: its ratings from the highest down, as its table shows them */
export type JamCategory = {
  id: string
  name: string
  description: null | string
  tiers: { rating: number, text: string }[]
  positionStep: number
}

export type RatingRank = `perfect` | `highest`

const t = createTranslator( translation )

/**
 * The backend's categories (an id and the highest rating) with their texts from the translation; a category the texts don't
 * know yet shows its id
 */
export function describeCategories( categories:CactuJamCategory[] ): JamCategory[] {
  return categories.map( category => {
    const key = `categories.${category.name}`
    const ratings = Array.from( { length:category.highestValue + 1 }, (_, index) => category.highestValue - index )

    return {
      id: category.name,
      name: findText( `${key}.name` ) ?? category.name,
      description: findText( `${key}.description` ),
      tiers: ratings.map( rating => ({ rating, text:findText( `${key}.tiers.${getTierKey( rating )}` ) ?? `` }) ),
      positionStep: category.positionStep,
    }
  } )
}

/**
 * The highest rating of the category, or it at the top place of its row (1, the most a voter can give); null where the place
 * within a rating doesn't count
 */
export function rankRating( category:JamCategory, rating:number, place:number ): null | RatingRank {
  if (!category.positionStep) return null
  if (!rating || rating !== category.tiers[ 0 ]?.rating) return null

  return place === 1 ? `perfect` : `highest`
}

/** The text under a key built from the backend's data, or null */
function findText( key:string ) {
  return t.has( key ) ? t( key ) : null
}
