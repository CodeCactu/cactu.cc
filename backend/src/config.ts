const config = {
  clientId: process.env.CACTU_CLIENT_ID!,
  clientSecret: process.env.CACTU_CLIENT_SECRET!,
  botToken: process.env.CACTU_BOT_TOKEN!,

  /** When the running jam's voting ends (an ISO date, e.g. `2026-11-15T23:59:00+01:00`); unset, votes are always accepted */
  votingEndsAt: process.env.CACTU_VOTING_ENDS_AT ? new Date( process.env.CACTU_VOTING_ENDS_AT ) : null,
}

export default config
