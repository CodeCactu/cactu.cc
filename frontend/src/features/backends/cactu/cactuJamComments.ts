import { queryClient } from "../queryClient"
import fetchCactu from "./fetchCactu"

export type GameId = string
export type CactuJamUserComments = Record<GameId, string>

const urn = `/api/games/comments/@my`

export function loadCactuJamUserComments() {
  return fetchCactu<{ comments: CactuJamUserComments }>( urn, { credentials:`include` } ).then( r => r.comments )
}

/** Saves the comment; with `keepalive` the request survives the page closing (a save sent on `pagehide`) */
export function saveCactuJamUserComment( gameId:GameId, comment:string, { keepalive = false } = {} ) {
  return fetchCactu<{ gameId: string, comment: string }>( urn, {
    method: `PUT`,
    body: { gameId, comment },
    credentials: `include`,
    keepalive,
  })
}

export function queryCactuJamComments() {
  return queryClient.query({
    queryKey: [ urn ],
    queryFn: () => loadCactuJamUserComments(),
  })
}
