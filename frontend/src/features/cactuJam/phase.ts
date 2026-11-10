import { createTranslator } from "@fet/translation"
import { EDITION } from "./edition"
import translation from "./_translation"

const DAY_MS = 24 * 60 * 60 * 1000

const t = createTranslator( translation )

/**
 * Where the running edition is at `now`: whether it is being voted on, how long until the voting ends (ms), and for how many
 * more days (a day begun counts whole, so the last evening is "1 dzień"), also as text
 */
export function getJamPhase( now = Date.now() ) {
  const msLeft = EDITION.votingEndsAt.getTime() - now
  const daysLeft = Math.max( 0, Math.ceil( msLeft / DAY_MS ) )

  return { isVoting:msLeft > 0, msLeft, daysLeft, timeLeft:t( `labels.daysLeft`, { count:daysLeft } ) }
}

export type JamPhase = ReturnType<typeof getJamPhase>
