import { createTranslator } from "@fet/translation"
import { createPortrait } from "@fet/pixelWorld"
import zabek from "./zabek"
import unux from "./unux"
import svebran from "./svebran"
import selcior from "./selcior"
import ranfisz from "./ranfisz"
import murshtin from "./murshtin"
import mszak from "./mszak"
import mergatic from "./mergatic"
import kubixii from "./kubixii"
import klimax from "./klimax"
import heartofmoe from "./heartofmoe"
import goral from "./goral"
import glutek from "./glutek"
import evolveye from "./evolveye"
import emajster from "./emajster"
import blacky from "./blacky"
import translation from "./_translation"

/** A character still to come: a numbered placeholder, unlocked at a level */
export type LockedCharacter = { number: number, unlockLevel: number }

/** Every character by its id, each with everything about it (its folder's `index.ts`) */
export const CHARACTERS = { evolveye, ranfisz, goral, mszak, zabek, glutek, klimax, svebran, kubixii, emajster, mergatic, unux, heartofmoe, selcior, blacky, murshtin }
export type CharacterId = keyof typeof CHARACTERS

export const CHARACTER_IDS = Object.keys( CHARACTERS ) as CharacterId[]

export const LOCKED_CHARACTERS:LockedCharacter[] = [ { number:17, unlockLevel:4 }, { number:18, unlockLevel:6 } ]

const t = createTranslator( translation )

/** The character's still picture: its own, or a frame of its sheet drawn in the browser */
export async function getCharacterPortrait( id:CharacterId ) {
  return CHARACTERS[ id ].portrait ?? createPortrait( CHARACTERS[ id ].sheet )
}

/** A locked character's placeholder name, and what unlocks it */
export function describeLocked({ number, unlockLevel }:LockedCharacter) {
  return { name:t( `locked.name`, { number } ), note:t( `locked.note`, { level:unlockLevel } ) }
}

export function isCharacterId( value:string | null ): value is CharacterId {
  return value !== null && value in CHARACTERS
}
