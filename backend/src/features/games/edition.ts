import db from "@/db"

/** `true`: open with no end set, `false`: not open, a date: open until then */
export type VotingOpenUntil = boolean | Date

export type Edition = {
  number: number
  theme: string
  extraThemes: string[]
  startsAt: Date
  endsAt: Date
  assets: string
  gameTraits: string[]
  description: null | string
  votingOpenUntil: VotingOpenUntil
}

type SerializedEdition = Omit<Edition, `extraThemes` | `startsAt` | `endsAt` | `gameTraits` | `votingOpenUntil`> & {
  extraThemesJson: string
  startsAt: string
  endsAt: string
  gameTraitsJson: string
  votingOpenUntilJson: string
}

db.run( `
  CREATE TABLE IF NOT EXISTS jamEditions (
    number              INTEGER PRIMARY KEY,
    updatedAt           TEXT DEFAULT CURRENT_TIMESTAMP,
    theme               TEXT NOT NULL,
    extraThemesJson     TEXT NOT NULL,
    startsAt            TEXT NOT NULL,
    endsAt              TEXT NOT NULL,
    assets              TEXT NOT NULL,
    gameTraitsJson      TEXT NOT NULL,
    description         TEXT,
    votingOpenUntilJson TEXT NOT NULL
  ) STRICT
` )

/** The columns an edition is read from (not `updatedAt`, which the API does not serve) */
const EDITION_COLUMNS = `number, theme, extraThemesJson, startsAt, endsAt, assets, gameTraitsJson, description, votingOpenUntilJson`

const getCurrentEditionQuery = db.prepare( `SELECT ${EDITION_COLUMNS} FROM jamEditions ORDER BY number DESC LIMIT 1` )
const getEditionQuery = db.prepare( `SELECT ${EDITION_COLUMNS} FROM jamEditions WHERE number = ?` )
const getAllEditionsQuery = db.prepare( `SELECT ${EDITION_COLUMNS} FROM jamEditions ORDER BY number` )
const saveEditionQuery = db.prepare( `
  INSERT INTO jamEditions (number, theme, extraThemesJson, startsAt, endsAt, assets, gameTraitsJson, description, votingOpenUntilJson)
  VALUES ($number, $theme, $extraThemesJson, $startsAt, $endsAt, $assets, $gameTraitsJson, $description, $votingOpenUntilJson)
  ON CONFLICT(number) DO UPDATE SET
    updatedAt           = CURRENT_TIMESTAMP,
    theme               = $theme,
    extraThemesJson     = $extraThemesJson,
    startsAt            = $startsAt,
    endsAt              = $endsAt,
    assets              = $assets,
    gameTraitsJson      = $gameTraitsJson,
    description         = $description,
    votingOpenUntilJson = $votingOpenUntilJson
` )

/** The running edition: the one with the highest number, or null before the first is saved */
export function getCurrentEdition() {
  const serialized = getCurrentEditionQuery.get() as SerializedEdition | null
  if (!serialized) return null

  return deserializeEdition( serialized )
}

export function getEdition( number:number ) {
  const serialized = getEditionQuery.get( number ) as SerializedEdition | null
  if (!serialized) return null

  return deserializeEdition( serialized )
}

/** Ordered by number */
export function getAllEditions() {
  const serializedEditions = getAllEditionsQuery.all() as SerializedEdition[]

  return serializedEditions.map( deserializeEdition )
}

export function saveEdition( edition:Edition ) {
  saveEditionQuery.run({
    $number: edition.number,
    $theme: edition.theme,
    $extraThemesJson: JSON.stringify( edition.extraThemes ),
    $startsAt: edition.startsAt.toISOString(),
    $endsAt: edition.endsAt.toISOString(),
    $assets: edition.assets,
    $gameTraitsJson: JSON.stringify( edition.gameTraits ),
    $description: edition.description,
    $votingOpenUntilJson: JSON.stringify( edition.votingOpenUntil ),
  })
}

export function isVotingOpen( edition:Edition, now = Date.now() ) {
  const { votingOpenUntil } = edition
  if (typeof votingOpenUntil === `boolean`) return votingOpenUntil

  return now < votingOpenUntil.getTime()
}

function deserializeEdition( serialized:SerializedEdition ) {
  const { extraThemesJson, startsAt, endsAt, gameTraitsJson, votingOpenUntilJson, ...edition } = serialized
  const votingOpenUntil = JSON.parse( votingOpenUntilJson ) as boolean | string

  return {
    ...edition,
    extraThemes: JSON.parse( extraThemesJson ) as string[],
    startsAt: new Date( startsAt ),
    endsAt: new Date( endsAt ),
    gameTraits: JSON.parse( gameTraitsJson ) as string[],
    votingOpenUntil: typeof votingOpenUntil === `boolean` ? votingOpenUntil : new Date( votingOpenUntil ),
  }
}
