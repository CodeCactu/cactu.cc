import fetchCactu from "./fetchCactu"
import type { CactuJamNumber } from "./cactuJamEdition"

export type CactuJamCategory = {
  name: string
  highestValue: number
}

export function loadCactuJamCategories( jamNumber:CactuJamNumber ) {
  return fetchCactu<{ categories: CactuJamCategory[] }>( createUrn( jamNumber ) ).then( r => r.categories )
}

function createUrn( jamNumber:CactuJamNumber ) {
  return `/api/gamejams/${jamNumber}/categories`
}
