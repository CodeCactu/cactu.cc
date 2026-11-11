import fetchCactu from "./fetchCactu"

/**
 * Until when the edition's games are voted on: `true` open with no end set, `false` not open (closed, or not started), or a
 * date: open until then
 */
export type CactuJamVotingOpenUntil = boolean | Date

/** An edition of CactuJam: what the games are made for, when, with what, and whether they are voted on */
export type CactuJamEdition = {
  /** The edition's number ("CactuJam #5"); the highest one is the running edition */
  number: number

  /** The main theme the games are made for; the theme category of the votes judges by it */
  theme: string

  /** Additional themes, of which the authors pick at least one; may be empty */
  extraThemes: string[]

  /** When the jam starts: the theme is revealed and making the games begins */
  startsAt: Date

  /** When making the games ends; always after `startsAt` */
  endsAt: Date

  /** The rules for the games' assets: own work, licences, crediting the authors, AI */
  assets: string

  /** Requirements every game of the edition has to meet (e.g. "runs in the browser"); may be empty */
  gameTraits: string[]

  /** Free text about the edition, shown above its terms (line breaks kept); null when there is none */
  description: null | string

  /** Whether votes and comments are taken; it also decides the voting's status shown on the site */
  votingOpenUntil: CactuJamVotingOpenUntil
}

/** The edition as JSON carries it: dates as ISO strings */
type SerializedCactuJamEdition = Omit<CactuJamEdition, `startsAt` | `endsAt` | `votingOpenUntil`> & {
  startsAt: string
  endsAt: string
  votingOpenUntil: boolean | string
}

/** The running edition, or null before the first one is announced */
export function loadCactuJamEdition() {
  return fetchCactu<{ edition: null | SerializedCactuJamEdition }>( `/api/games/editions/@current` ).then( r => r.edition && deserializeEdition( r.edition ) )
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
