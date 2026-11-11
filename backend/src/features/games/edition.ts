import db from "@/db"

/**
 * Until when the edition's games are voted on: `true` open with no end set, `false` not open (closed, or not started), or a
 * date: open until then
 */
export type VotingOpenUntil = boolean | Date

/** An edition of CactuJam: what the games are made for, when, with what, and whether they are voted on */
export type Edition = {
  /** The edition's number ("CactuJam #5"); the highest one is the running edition. Saving a number again replaces it */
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
  votingOpenUntil: VotingOpenUntil
}

/**
 * An edition as the `jamEditions` table stores it: dates as ISO strings in UTC, lists and `votingOpenUntil` as JSON. The table
 * also keeps `updatedAt`, set by the database on every save (for checking edits; it is not selected, so the API does not serve it)
 */
type SerializedEdition = Omit<Edition, `extraThemes` | `startsAt` | `endsAt` | `gameTraits` | `votingOpenUntil`> & {
  /** JSON array of strings */
  extraThemesJson: string
  startsAt: string
  endsAt: string
  /** JSON array of strings */
  gameTraitsJson: string
  /** JSON `true`, `false` or an ISO date string */
  votingOpenUntilJson: string
}

db.run( `
  CREATE TABLE IF NOT EXISTS jamEditions (
    number              INTEGER PRIMARY KEY,
    updatedAt           DATETIME DEFAULT CURRENT_TIMESTAMP,
    theme               TEXT NOT NULL,
    extraThemesJson     TEXT NOT NULL,
    startsAt            TEXT NOT NULL,
    endsAt              TEXT NOT NULL,
    assets              TEXT NOT NULL,
    gameTraitsJson      TEXT NOT NULL,
    description         TEXT,
    votingOpenUntilJson TEXT NOT NULL
  )
` )

const getCurrentEditionQuery = db.prepare( `
  SELECT number, theme, extraThemesJson, startsAt, endsAt, assets, gameTraitsJson, description, votingOpenUntilJson
  FROM jamEditions
  ORDER BY number DESC
  LIMIT 1
` )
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

/** Saves an edition, replacing the one with the same number */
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

/** Whether votes and comments are taken at `now`: only while the running edition's voting is open */
export function isVotingOpen( now = Date.now() ) {
  const votingOpenUntil = getCurrentEdition()?.votingOpenUntil ?? false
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
