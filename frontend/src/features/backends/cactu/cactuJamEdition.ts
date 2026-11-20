import fetchCactu, { type LoadOptions } from "./fetchCactu"

export type CactuJamNumber = number | `@current`

/** `true`: open with no end set, `false`: not open, a date: open until then */
export type CactuJamVotingOpenUntil = boolean | Date

export type CactuJamEdition = {
  number: number
  theme: string
  extraThemes: string[]
  startsAt: Date
  endsAt: Date
  assets: string
  gameTraits: string[]
  description: null | string
  votingOpenUntil: CactuJamVotingOpenUntil
}

type SerializedCactuJamEdition = Omit<CactuJamEdition, `startsAt` | `endsAt` | `votingOpenUntil`> & {
  startsAt: string
  endsAt: string
  votingOpenUntil: boolean | string
}

export function loadCactuJamEdition( jamNumber:CactuJamNumber = `@current`, options?:LoadOptions ) {
  return fetchCactu<{ gamejam: null | SerializedCactuJamEdition }>( createUrn( jamNumber ), options ).then( r => r.gamejam && deserializeEdition( r.gamejam ) )
}

function createUrn( jamNumber:CactuJamNumber ) {
  return `/api/v1/gamejams/${jamNumber}`
}

function deserializeEdition( serialized:SerializedCactuJamEdition ) {
  const { startsAt, endsAt, votingOpenUntil } = serialized

  return {
    ...serialized,
    startsAt: new Date( startsAt ),
    endsAt: new Date( endsAt ),
    votingOpenUntil: typeof votingOpenUntil === `boolean` ? votingOpenUntil : new Date( votingOpenUntil ),
  }
}
