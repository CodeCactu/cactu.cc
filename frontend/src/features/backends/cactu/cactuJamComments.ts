import { queryClient } from "../queryClient"
import fetchCactu from "./fetchCactu"
import type { GameId } from "./cactuJamGame"
import type { CactuJamNumber } from "./cactuJamEdition"

export type CactuJamUserComments = Record<GameId, string>

export function loadCactuJamUserComments( jamNumber:CactuJamNumber ) {
  return fetchCactu<{ comments: CactuJamUserComments }>( createUrn( jamNumber ), { credentials:`include` } ).then( r => r.comments )
}

/** With `keepalive` the request survives the page closing (a save sent on `pagehide`) */
export function saveCactuJamUserComment( jamNumber:CactuJamNumber, gameId:GameId, comment:string, { keepalive = false } = {} ) {
  return fetchCactu<{ gameId: GameId, comment: string }>( createUrn( jamNumber ), {
    method: `PUT`,
    body: { gameId, comment },
    credentials: `include`,
    keepalive,
  })
}

export function queryCactuJamComments( jamNumber:CactuJamNumber ) {
  return queryClient.query({
    queryKey: [ createUrn( jamNumber ) ],
    queryFn: () => loadCactuJamUserComments( jamNumber ),
  })
}

function createUrn( jamNumber:CactuJamNumber ) {
  return `/api/v1/gamejams/${jamNumber}/comments/@my`
}
