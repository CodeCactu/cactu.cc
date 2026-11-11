/*
  Pressing the pointer on a world casts a spell: while it's held, the trails (the world's pixels and the void's dots) are
  stronger and stay, so the pointer draws; on release the whole stroke flares through its colours and dissolves at once.
  Shared by both trails, so a stroke crossing from a world into the void is one spell
*/

/** A mark of a trail drawn while a spell was cast; `releasedAt` is set once the spell is released */
export type SpellMark = { createdAt: number, releasedAt?: number }

/**
 * In ms: how long a mark lives while the spell is held, how long the stroke takes to dissolve once released, and how long
 * the trails stay faint after a click
 */
const SPELL = { lifetime:4000, releaseTime:450, calmTime:1000 }

export const spell = { isCasting:false, releasedAt:0, clickedAt:-Infinity }

export function castSpell() {
  if (spell.isCasting) return

  spell.isCasting = true
  addEventListener( `pointerup`, releaseSpell )
  addEventListener( `pointercancel`, releaseSpell )
  addEventListener( `blur`, releaseSpell )
}

export function releaseSpell() {
  spell.isCasting = false
  spell.releasedAt = performance.now()
  removeEventListener( `pointerup`, releaseSpell )
  removeEventListener( `pointercancel`, releaseSpell )
  removeEventListener( `blur`, releaseSpell )
}

/**
 * How faint the trails are drawn at `time`: 1 right after a click, back to 0 (as usual) over `SPELL.calmTime`, so moving
 * off doesn't draw a bright line out of the click's burst
 */
export function measureFaintness( time:number ) {
  return Math.max( 0, 1 - (time - spell.clickedAt) / SPELL.calmTime )
}

/**
 * How far a spell's mark is gone, 0 to 1: slowly while the spell is held, and all of it within `SPELL.releaseTime` once
 * released (the first frame after the release stamps the mark)
 */
export function measureSpellAge( mark:SpellMark, time:number ) {
  if (!spell.isCasting && mark.releasedAt === undefined) mark.releasedAt = spell.releasedAt

  const age = (time - mark.createdAt) / SPELL.lifetime
  if (mark.releasedAt === undefined) return age

  return Math.max( age, (time - mark.releasedAt) / SPELL.releaseTime )
}
