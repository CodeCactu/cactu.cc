import { createTranslator } from "@fet/translation"
import translation from "./_translation"
import type { CactuJamVotingOpenUntil } from "@fet/backends/cactu"

const DAY_MS = 24 * 60 * 60 * 1000

const t = createTranslator( translation )

/**
 * Where an edition's voting is at `now`: whether it is open, and, when it has an end, that end, how long until it (ms) and
 * for how many more days as text (a day begun counts whole, so the last evening is "1 dzień"). Open with no end set, or
 * closed, it has no end: `endsAt`, `msLeft` and `timeLeft` are null
 */
export function getJamPhase( votingOpenUntil:CactuJamVotingOpenUntil, now = Date.now() ) {
  if (typeof votingOpenUntil === `boolean`) return { isVoting:votingOpenUntil, endsAt:null, msLeft:null, timeLeft:null }

  const msLeft = votingOpenUntil.getTime() - now
  const daysLeft = Math.max( 0, Math.ceil( msLeft / DAY_MS ) )

  return { isVoting:msLeft > 0, endsAt:votingOpenUntil, msLeft, timeLeft:t( `labels.daysLeft`, { count:daysLeft } ) }
}

export type JamPhase = ReturnType<typeof getJamPhase>
