import { categories } from "./categories"
import type { AccountVotes } from "./votes"
import type { GameId } from "./games"

export type ScoredGame = {
  id: GameId
  authorId: number | string
}

export type ScoredVoter = {
  id: number | string
  votes: AccountVotes
}

export type Rating = {
  level: number
  /** 0 for the lowest rated game of its level */
  position: number
  levelSize: number
}

export const LEVEL_POINTS = 20

/** Of a level, per place within the level: 0.1 is 2 points of a quality category's 20 per level; 0 turns it off */
export const POSITION_STEPS:Record<string, number> = {
  theme: 0.1,
  readability: 0.1,
  impressions: 0.1,
  realisation: 0.1,
  rules: 0,
  bonus: 0.1,
}

export const QUALITY_WEIGHTS:Record<string, number> = {
  impressions: 2.5,
  realisation: 2,
  readability: 2,
  bonus: 4,
}

/** By the voter's theme rating: 0, 1, 2, linear between */
const THEME_FACTORS = [ 0.4, 0.8, 1 ]

/** By the voter's rules rating: 0 (a report of a violation), 1 (doubts), 2; a confirmed violation replaces them with `VIOLATION_FACTORS` */
const RULES_FACTORS = [ 0.4, 0.8, 1 ]

/** Of the whole game's score */
export const VIOLATION_FACTORS = { confirmed:0.4 }
export type ViolationKind = keyof typeof VIOLATION_FACTORS

export const VIOLATION_KINDS = Object.keys( VIOLATION_FACTORS ) as [ ViolationKind, ...ViolationKind[] ]

export const MAX_BONUSES = 2

/** The formula up to CactuJam #16, for comparison: every category adds points */
const OLD_WEIGHTS:Record<string, number> = {
  theme: 5,
  impressions: 2.5,
  realisation: 2,
  rules: 5,
  readability: 1,
  bonus: 5,
}

const OLD_POSITION_POINTS = 2

/**
 * The results of a CactuJam, the highest score first. Every rating counts with its place within its level: a game rated higher
 * within the level gets `POSITION_STEPS` of a level more per place (level 0 gets none). A voter's points for a game:
 * (impressions × 2.5 + realisation × 2 + readability × 2 + bonus × 4) × 20 per level, × the theme factor of the voter's rating
 * (0 → 0.4, 1 → 0.8, 2 → 1, linear between), × the rules factor of the voter's rating (0, a report → 0.4, 1 → 0.8, 2 → 1). A
 * game's score: its voters' points summed. A confirmed rules violation (`violations`, by game id) multiplies the whole score
 * instead, and its voters' rules factors become 1. Only complete votes count (every game in every category), never the
 * author's own. The old formula is kept for comparison
 */
export function calculateResults<Game extends ScoredGame, Voter extends ScoredVoter>( games:Game[], voters:Voter[], violations:Record<string, ViolationKind> = {} ) {
  const isComplete = (voter:Voter) => games.every( game => categories.every( category => findRating( voter.votes, category.name, game.id ) ) )
  const countedVoters = voters.filter( isComplete )
  const skippedVoters = voters.filter( voter => !isComplete( voter ) )

  const results = games.map( game => {
    const violation = violations[ game.id ] ?? null
    const violationFactor = !violation ? 1 : VIOLATION_FACTORS[ violation ]

    const votes = countedVoters.map( voter => {
      const ratings = Object.fromEntries( categories.map( ({ name }) => [ name, findRating( voter.votes, name, game.id )! ] ) )
      const qualityPoints = Object.fromEntries( Object.keys( QUALITY_WEIGHTS ).map( category => [ category, scoreQuality( ratings[ category ]!, category ) ] ) )
      const quality = Object.values( qualityPoints ).reduce( (sum, points) => sum + points, 0 )
      const themeFactor = interpolateFactor( THEME_FACTORS, measureRating( ratings.theme!, `theme` ) )
      const rulesFactor = violation ? 1 : interpolateFactor( RULES_FACTORS, measureRating( ratings.rules!, `rules` ) )
      const oldPoints = Object.entries( OLD_WEIGHTS ).reduce( (sum, [ category, weight ]) => sum + scoreOldRating( ratings[ category ]!, weight ), 0 )

      return {
        voter,
        isSelf: voter.id === game.authorId,
        isReport: !ratings.rules!.level,
        ratings,
        qualityPoints,
        quality,
        factors: { theme:themeFactor, rules:rulesFactor },
        points: quality * themeFactor * rulesFactor,
        oldPoints,
      }
    } )

    const countedVotes = votes.filter( vote => !vote.isSelf )
    const averageTheme = !countedVotes.length ? 0 : countedVotes.reduce( (sum, vote) => sum + measureRating( vote.ratings.theme!, `theme` ), 0 ) / countedVotes.length

    // Summed as shown, every voter's points rounded
    const points = countedVotes.reduce( (sum, vote) => sum + Math.round( vote.points ), 0 )

    return {
      game,
      votes,
      countedVotes,
      averageTheme,
      violation,
      violationFactor,
      points,
      score: Math.round( points * violationFactor ),
      oldScore: Math.round( countedVotes.reduce( (sum, vote) => sum + vote.oldPoints, 0 ) ),
    }
  } )

  const scores = results.map( result => result.score )
  const oldScores = results.map( result => result.oldScore )

  const ranking = results
    .map( result => ({ ...result, place:findPlace( result.score, scores ), oldPlace:findPlace( result.oldScore, oldScores ) }) )
    .toSorted( (a, b) => b.score - a.score )

  const reports = ranking.flatMap( result => result.countedVotes.filter( vote => vote.isReport ).map( vote => ({ game:result.game, voter:vote.voter }) ) )
  const overBonusLimit = countedVoters.filter( voter => (voter.votes.bonus?.t1 ?? []).length > MAX_BONUSES )

  return { countedVoters, skippedVoters, ranking, reports, overBonusLimit }
}

/** The game's rating in the category, or null when it is not rated there or sits in a tier the category doesn't have */
export function findRating( votes:AccountVotes, category:string, gameId:string ): null | Rating {
  const highestLevel = categories.find( known => known.name === category )?.highestValue ?? 0

  for (const [ tier, gameIds ] of Object.entries( votes[ category ] ?? {} )) {
    const position = gameIds.indexOf( gameId as GameId )
    if (position === -1) continue

    const level = Number( tier.slice( 1 ) )
    if (!/^t\d+$/.test( tier ) || level > highestLevel) return null

    return { level, position, levelSize:gameIds.length }
  }

  return null
}

/** The rating's level raised by its place within the level */
export function measureRating( rating:Rating, category:string ) {
  return rating.level + measurePositionBonus( rating, category )
}

/** Of a level, for the rating's place within its level; none at level 0 */
export function measurePositionBonus( { level, position }:Rating, category:string ) {
  if (!level) return 0

  return position * (POSITION_STEPS[ category ] ?? 0)
}

function scoreQuality( rating:Rating, category:string ) {
  return measureRating( rating, category ) * LEVEL_POINTS * QUALITY_WEIGHTS[ category ]!
}

function scoreOldRating( { level, position }:Rating, weight:number ) {
  if (!level) return 0

  return (level * LEVEL_POINTS + position * OLD_POSITION_POINTS) * weight
}

/** The factor of a rating from the factors of its whole levels: linear between them, and past the highest one */
function interpolateFactor( factors:number[], rating:number ) {
  const lowerLevel = Math.min( Math.floor( rating ), factors.length - 2 )
  const lowerFactor = factors[ lowerLevel ]!
  const upperFactor = factors[ lowerLevel + 1 ]!

  return lowerFactor + (upperFactor - lowerFactor) * (rating - lowerLevel)
}

/** Ties share a place */
function findPlace( score:number, allScores:number[] ) {
  return allScores.filter( other => other > score ).length + 1
}
