import { queryClient } from "../queryClient"
import fetchCactu from "./fetchCactu"
import type { CactuJamGameAuthor, GameId } from "./cactuJamGame"
import type { CactuJamNumber } from "./cactuJamEdition"
import type { CactuJamUserComments } from "./cactuJamComments"

export type CategoryName = string
export type VotesInCategory = Record<string, GameId[]>
export type CactuJamUserVotes = Record<CategoryName, VotesInCategory>

export type CactuJamVoter = {
  account: CactuJamGameAuthor
  updatedAt: Date
  votes: CactuJamUserVotes
  comments: CactuJamUserComments
}

type SerializedVoter = Omit<CactuJamVoter, `updatedAt`> & {
  updatedAt: string
}

export function loadCactuJamUserVotes( jamNumber:CactuJamNumber ) {
  return fetchCactu<{ votes: CactuJamUserVotes }>( createUrn( jamNumber ), { credentials:`include` } ).then( r => r.votes )
}

export function saveCactuJamUserVotes( jamNumber:CactuJamNumber, votes:CactuJamUserVotes ) {
  return fetchCactu( createUrn( jamNumber ), { method:`PUT`, body:{ votes }, credentials:`include` } )
}

/** Everyone who voted or commented in the jam, by the account's name; needs `gamejams.manage` */
export async function loadCactuJamVoters( jamNumber:CactuJamNumber ) {
  const { voters } = await fetchCactu<{ voters: SerializedVoter[] }>( `/api/v1/gamejams/${jamNumber}/votes`, { credentials:`include` } )
  return voters.map( voter => ({ ...voter, updatedAt:new Date( voter.updatedAt ) }) )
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
