import { queryClient } from "../queryClient"
import fetchCactu, { type LoadOptions } from "./fetchCactu"
import type { CactuJamNumber } from "./cactuJamEdition"

/** `kind` stays a string: a kind without a text yet still shows, as a download */
export type CactuJamGameLink = { kind: string, uri: string }

export type CactuJamGameAuthor = {
  id: number
  name: string
  avatarUri: null | string
}

export type GameId = string & { readonly [ gameIdBrand ]: true }
declare const gameIdBrand:unique symbol

export type CactuJamGame = {
  id: GameId
  slug: string
  name: string
  description: null | string
  links: [ CactuJamGameLink, ...CactuJamGameLink[] ]
  author: CactuJamGameAuthor
  thumbnailUri: null | string
}

/** The games of the jam `jamNumber`, in the order they were added */
export function loadCactuJamGames( jamNumber:CactuJamNumber, options?:LoadOptions ) {
  return fetchCactu<{ games: CactuJamGame[] }>( createUrn( jamNumber ), options ).then( r => r.games )
}

export function queryCactuJamGames( jamNumber:CactuJamNumber ) {
  return queryClient.query({
    queryKey: [ createUrn( jamNumber ) ],
    queryFn: () => loadCactuJamGames( jamNumber ),
  })
}

function createUrn( jamNumber:CactuJamNumber ) {
  return `/api/v1/gamejams/${jamNumber}/games`
}
