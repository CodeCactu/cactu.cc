import type { Cactus, Ground, Prop, Sheet, SkyArt, SparkKind, Terrain, WorldCharacter } from "@fet/pixelWorld"
import type { CharacterProp, PropName } from "./props"

/** [ name, how many, options ]: props scattered over the sky at seeded places */
export type ScatteredProp = [name:PropName, count:number, options?:Partial<Prop>]

/**
 * Everything about one character, in its own folder (`<id>/index.ts`, its description in `<id>/_translation/`): its name,
 * its sprite sheet and portrait, and its world at night
 */
export type Character = {
  name: string
  /** A line about who the character is, in the page's language */
  note: () => string
  sheet: Sheet
  /** Its still picture; without one, a frame of its sheet is drawn in the browser */
  portrait?: string
  world: CharacterWorld
}

/**
 * A character's world at night. `base` is its sky's colour, `glow` its light (and the page's while it is shown); the colours
 * not given come from the world's defaults. `scatter` spreads small things over the whole sky, `skyArt` and `trailSpark`
 * replace the default aurora in its light and the default twinkle
 */
export type CharacterWorld = {
  base: string
  glow: string
  terrain: Terrain
  ground: Ground | null
  driftingClouds?: number
  colors: {
    farHills: string
    nearHills: string
    farRim?: string
    nearRim?: string
    ground?: string
    groundRim?: string
    pebble?: string
    cloud?: string
    cloudShade?: string
  }
  cacti?: Cactus[]
  props: CharacterProp[]
  scatter: ScatteredProp[]
  walkers: WorldCharacter[]
  skyArt?: Pick<SkyArt, `aurora` | `body`>
  trailSpark?: { kind: SparkKind, color: string }
}
