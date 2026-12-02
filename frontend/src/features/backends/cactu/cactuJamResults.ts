import fetchCactu from "./fetchCactu"
import type { CategoryName } from "./cactuJamVotes"
import type { GameId } from "./cactuJamGame"
import type { CactuJamNumber } from "./cactuJamEdition"

export type CactuJamViolationKind = `confirmed`

export type CactuJamViolations = Partial<Record<GameId, CactuJamViolationKind>>

export type CactuJamRating = {
  level: number
  /** 0 for the lowest rated game of its level */
  position: number
  levelSize: number
}

export type CactuJamResultVote = {
  voterId: number
  /** The author's own vote: shown, never counted */
  isSelf: boolean
  isReport: boolean
  ratings: Record<CategoryName, CactuJamRating>
  qualityPoints: Record<CategoryName, number>
  quality: number
  factors: Record<CategoryName, number>
  points: number
  oldPoints: number
}

export type CactuJamGameResult = {
  gameId: GameId
  place: number
  score: number
  points: number
  violation: null | CactuJamViolationKind
  violationFactor: number
  oldScore: number
  oldPlace: number
  votes: CactuJamResultVote[]
}

export type CactuJamReport = {
  gameId: GameId
  voterId: number
}

export type CactuJamFormula = {
  levelPoints: number
  /** Of the categories whose points are added up; the others multiply their sum */
  qualityWeights: Record<CategoryName, number>
  /** Of a level, per place within the level */
  positionSteps: Record<CategoryName, number>
}

export type CactuJamResults = {
  formula: CactuJamFormula
  violationFactors: Record<CactuJamViolationKind, number>
  maxBonuses: number
  countedVoterIds: number[]
  skippedVoterIds: number[]
  overBonusLimitVoterIds: number[]
  reports: CactuJamReport[]
  ranking: CactuJamGameResult[]
}

/** The jam's results, the highest score first, with the `violations` counted as confirmed; needs `gamejams.manage` */
export function loadCactuJamResults( jamNumber:CactuJamNumber, violations:CactuJamViolations ) {
  const query = new URLSearchParams( Object.entries( violations ).map( ([ gameId, kind ]) => [ `violation`, `${gameId}:${kind}` ] ) )
  return fetchCactu<CactuJamResults>( `/api/v1/gamejams/${jamNumber}/results?${query}`, { credentials:`include` } )
}
