import { createTranslator } from "@fet/translation"
import { createPortrait } from "@fet/pixelWorld"
import unux from "./unux"
import tomangelo from "./tomangelo"
import svebran from "./svebran"
import somka from "./somka"
import selcior from "./selcior"
import ranfisz from "./ranfisz"
import pooshek from "./pooshek"
import murshtin from "./murshtin"
import mergatic from "./mergatic"
import mechutea from "./mechutea"
import kubixii from "./kubixii"
import klimax from "./klimax"
import heartofmoe from "./heartofmoe"
import evolveye from "./evolveye"
import emajster from "./emajster"
import blacky from "./blacky"
import translation from "./_translation"

/** A character still to come: a numbered placeholder, unlocked at a level */
export type LockedCharacter = { number: number, unlockLevel: number }

/** Every character by its id, each with everything about it (its folder's `index.ts`) */
export const CHARACTERS = { evolveye, ranfisz, tomangelo, mechutea, pooshek, somka, klimax, svebran, kubixii, emajster, mergatic, unux, heartofmoe, selcior, blacky, murshtin }
export type CharacterId = keyof typeof CHARACTERS

export const CHARACTER_IDS = Object.keys( CHARACTERS ) as CharacterId[]

export const LOCKED_CHARACTERS:LockedCharacter[] = [ { number:17, unlockLevel:4 }, { number:18, unlockLevel:6 } ]

const t = createTranslator( translation )

/** The character's still picture: its own, or a frame of its sheet drawn in the browser */
export async function getCharacterPortrait( id:CharacterId ) {
  return CHARACTERS[ id ].portrait ?? createPortrait( CHARACTERS[ id ].sheet )
}

/** A locked character's placeholder name */
export function getLockedName({ number }:LockedCharacter) {
  return t( `locked.name`, { number } )
}

export function isCharacterId( value:string | null ): value is CharacterId {
  return value !== null && value in CHARACTERS
}
