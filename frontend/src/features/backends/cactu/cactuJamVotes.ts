import { queryClient } from "../queryClient"
import fetchCactu from "./fetchCactu"
import type { GameId } from "./cactuJamGame"
import type { CactuJamNumber } from "./cactuJamEdition"

export type CategoryName = string
export type VotesInCategory = Record<string, GameId[]>
export type CactuJamUserVotes = Record<CategoryName, VotesInCategory>

export function loadCactuJamUserVotes( jamNumber:CactuJamNumber ) {
  return fetchCactu<{ votes: CactuJamUserVotes }>( createUrn( jamNumber ), { credentials:`include` } ).then( r => r.votes )
}

export function saveCactuJamUserVotes( jamNumber:CactuJamNumber, votes:CactuJamUserVotes ) {
  return fetchCactu( createUrn( jamNumber ), { method:`PUT`, body:{ votes }, credentials:`include` } )
}

export function queryCactuJamVotes( jamNumber:CactuJamNumber ) {
  return queryClient.query({
    queryKey: [ createUrn( jamNumber ) ],
    queryFn: () => loadCactuJamUserVotes( jamNumber ),
  })
}

function createUrn( jamNumber:CactuJamNumber ) {
  return `/api/v1/gamejams/${jamNumber}/votes/@my`
}
