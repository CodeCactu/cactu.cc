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
}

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
    }
  } )
}

/** The text under a key built from the backend's data, or null */
function findText( key:string ) {
  return t.has( key ) ? t( key ) : null
}
