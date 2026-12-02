import fetchCactu, { type LoadOptions } from "./fetchCactu"
import type { CactuJamNumber } from "./cactuJamEdition"

export type CactuJamCategory = {
  name: string
  highestValue: number
  positionStep: number
}

export function loadCactuJamCategories( jamNumber:CactuJamNumber, options?:LoadOptions ) {
  return fetchCactu<{ categories: CactuJamCategory[] }>( createUrn( jamNumber ), options ).then( r => r.categories )
}

function createUrn( jamNumber:CactuJamNumber ) {
  return `/api/v1/gamejams/${jamNumber}/categories`
}
