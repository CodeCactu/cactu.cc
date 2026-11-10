import type { WorldCharacter } from "./types"

/** The room kept between a character's start and the visible part's right end, and its shortest walk, as fractions of the width */
const START_MARGIN = 0.06
const SHORTEST_WALK = 0.05

/**
 * The character moved into the part of its world that shows, `from`–`to` (fractions of the world's width): it starts there
 * and walks only there. A page uses it when something covers part of the world (a list, a title, the void's bites)
 */
export function keepWithin( character:WorldCharacter, from:number, to:number ): WorldCharacter {
  const startX = Math.min( to - START_MARGIN, Math.max( from, character.startX ) )
  if (!character.walkRange) return { ...character, startX }

  const [ walkFrom, walkTo ] = character.walkRange

  return { ...character, startX, walkRange:[ Math.max( from, walkFrom ), Math.min( to, Math.max( from + SHORTEST_WALK, walkTo ) ) ] }
}
