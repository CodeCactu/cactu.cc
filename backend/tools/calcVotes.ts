/// <reference types="bun" />

/*
  The results of a CactuJam, run from backend/:
    bun tools/calcVotes.ts <jamNumber> [--full] [--db <path>]   the jam from the database pulled by `tools/_pull-db.sh`, read-only
    bun tools/calcVotes.ts --api [origin] [jamNumber] [--full]  the jam live from the backend (default http://localhost:3001, the
                                                                current jam without a number); needs CACTU_API_KEY of the `tools` account
    bun tools/calcVotes.ts --votes <path> [--full]              a jam from a JSON file (`Jam`), e.g. `tools/votesSample.json`
  With --status (-s), instead of the results: every voter's ratings in every category, and the games they have not rated yet

  Every rating counts with its place within its level: a game rated higher within the level gets `POSITION_STEPS` of a level
  more per place (level 0 gets none). A voter's points for a game: (impressions × 2.5 + realisation × 2 + readability × 2 +
  bonus × 4) × 20 per level, × the theme factor of the voter's rating (0 → 0.4, 1 → 0.8, 2 → 1, linear between), × the rules
  factor of the voter's rating (1 → 0.8, 2 → 1, linear between). A game's score: its voters' points summed, × the factor of a
  confirmed rules violation. A rules 0 is a report to check: it counts only once listed in `CONFIRMED_VIOLATIONS`. Only
  complete votes count (every game in every category), never the author's own. The old formula is shown for comparison
*/

import { Database } from "bun:sqlite"
import { categories } from "@fet/games/categories"
import exitWithError from "./lib/exitWithError"

/** Category → rating level (`t<level>`) → game ids, the lowest rated first */
type Votes = Record<string, Record<string, string[]>>

type Game = {
  id: string
  name: string
  author: string
}

type Voter = {
  name: string
  votes: Votes
  updatedAt?: string
}

type Jam = {
  number: number
  theme: string
  games: Game[]
  voters: Voter[]
}

type Rating = {
  level: number
  /** 0 for the lowest rated game of its level */
  position: number
  levelSize: number
}

type VoteRow = {
  name: string
  votesJson: string
  updatedAt: string
}

type ApiGame = {
  id: string
  name: string
  author: { name: string }
}

type ApiVoter = {
  account: { name: string }
  updatedAt: string
  votes: Votes
}

const USAGE = `Usage: bun tools/calcVotes.ts <jamNumber> [--full] [--status] [--db <path>], bun tools/calcVotes.ts --api [origin] [jamNumber] [--full] [--status], or bun tools/calcVotes.ts --votes <path> [--full] [--status]`

const DEFAULT_API_ORIGIN = `http://localhost:3001`

const LEVEL_POINTS = 20

/** Of a level, per place within the level: 0.1 is 2 points of a quality category's 20 per level; 0 turns it off */
const POSITION_STEPS:Record<string, number> = {
  theme: 0.1,
  readability: 0.1,
  impressions: 0.1,
  realisation: 0.1,
  rules: 0,
  bonus: 0.1,
}

const QUALITY_WEIGHTS:Record<string, number> = {
  impressions: 2.5,
  realisation: 2,
  readability: 2,
  bonus: 4,
}

/** By the voter's theme rating: 0, 1, 2, linear between */
const THEME_FACTORS = [ 0.4, 0.8, 1 ]

/** By the voter's rules rating: 0 (a report, which changes nothing until confirmed), 1, 2, linear between */
const RULES_FACTORS = [ 1, 0.8, 1 ]

/** Game id → the factor of its confirmed rules violation (e.g. 0.3 for a minor one, 0.1 for a serious one) */
const CONFIRMED_VIOLATIONS:Record<string, number> = {}

const MAX_BONUSES = 2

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

const COLORS = {
  reset: `\x1b[0m`,
  bold: `\x1b[1m`,
  gold: `\x1b[38;2;255;215;0m`,
  game: `\x1b[38;2;255;170;0m`,
  voter: `\x1b[38;2;0;255;255m`,
  category: `\x1b[38;2;140;140;140m`,
  points: `\x1b[38;2;0;255;127m`,
  factor: `\x1b[38;2;150;180;255m`,
  calculation: `\x1b[38;2;100;100;100m`,
  gray: `\x1b[38;2;100;100;100m`,
  title: `\x1b[38;2;255;255;255;1m`,
  warning: `\x1b[48;2;255;0;0;38;2;255;255;255;1m`,
  zero: `\x1b[38;2;255;255;255;1m`,
  maxTier: `\x1b[38;2;255;215;0;1m`,
  /** The highest level and the highest place in it */
  perfect: `\x1b[38;2;255;0;255;1m`,
}

const CATEGORY_NAMES:Record<string, string> = {
  theme: `Temat`,
  readability: `Czytelność`,
  impressions: `Ogólne wrażenie`,
  realisation: `Ogólna realizacja`,
  rules: `Zgodność z zasadami`,
  bonus: `Wyróżnienie`,
}

/** Of a rating's line in the --full details: its category, rating, calculation */
const COLUMN_WIDTHS = { category:19, rating:18, calculation:20 }

const PLACE_COLORS = [ COLORS.gold, `\x1b[38;2;192;192;192m`, `\x1b[38;2;205;127;50m` ]
const MEDALS = [ `🥇`, `🥈`, `🥉` ]

const isFull = Bun.argv.includes( `--full` ) || Bun.argv.includes( `-f` )
const isStatus = Bun.argv.includes( `--status` ) || Bun.argv.includes( `-s` )
const isFromApi = Bun.argv.includes( `--api` )
const votesPath = readOption( `--votes` )
const jam = votesPath ? await Bun.file( votesPath ).json() as Jam : isFromApi ? await loadJamFromApi() : loadJamFromDb()

const isComplete = (voter:Voter) => jam.games.every( game => categories.every( category => findRating( voter.votes, category.name, game.id ) ) )
const countedVoters = jam.voters.filter( isComplete )
const skippedVoters = jam.voters.filter( voter => !isComplete( voter ) )

const results = jam.games.map( game => {
  const isViolationConfirmed = Object.hasOwn( CONFIRMED_VIOLATIONS, game.id )

  const votes = countedVoters.map( voter => {
    const ratings = Object.fromEntries( categories.map( ({ name }) => [ name, findRating( voter.votes, name, game.id )! ] ) )
    const quality = Object.keys( QUALITY_WEIGHTS ).reduce( (sum, category) => sum + scoreQuality( ratings[ category ]!, category ), 0 )
    const themeFactor = interpolateFactor( THEME_FACTORS, measureRating( ratings.theme!, `theme` ) )
    const rulesFactor = isViolationConfirmed ? 1 : interpolateFactor( RULES_FACTORS, measureRating( ratings.rules!, `rules` ) )
    const oldPoints = Object.entries( OLD_WEIGHTS ).reduce( (sum, [ category, weight ]) => sum + scoreOldRating( ratings[ category ]!, weight ), 0 )

    return { voter, isSelf:voter.name === game.author, ratings, quality, themeFactor, rulesFactor, points:quality * themeFactor * rulesFactor, oldPoints }
  } )

  const countedVotes = votes.filter( vote => !vote.isSelf )
  const averageTheme = !countedVotes.length ? 0 : countedVotes.reduce( (sum, vote) => sum + measureRating( vote.ratings.theme!, `theme` ), 0 ) / countedVotes.length
  const violationFactor = CONFIRMED_VIOLATIONS[ game.id ] ?? 1
  // Summed as shown, every voter's points rounded
  const points = countedVotes.reduce( (sum, vote) => sum + Math.round( vote.points ), 0 )

  return {
    game,
    votes,
    countedVotes,
    averageTheme,
    violationFactor,
    points,
    score: Math.round( points * violationFactor ),
    oldScore: Math.round( countedVotes.reduce( (sum, vote) => sum + vote.oldPoints, 0 ) ),
  }
} )

const rankedResults = results.toSorted( (a, b) => b.score - a.score )
const scores = results.map( result => result.score )
const oldScores = results.map( result => result.oldScore )
const findPlace = (score:number, allScores:number[]) => allScores.filter( other => other > score ).length + 1

console.log( `\n${COLORS.bold}CactuJam #${jam.number}: ${COLORS.title}${jam.theme}${COLORS.reset}` )
console.log( `Policzone głosy: ${countedVoters.length} (${countedVoters.map( voter => voter.name ).join( `, ` )})` )
if (skippedVoters.length) console.log( `${COLORS.warning} Pominięte, niepełne: ${skippedVoters.map( voter => voter.name ).join( `, ` )} ${COLORS.reset}` )

const reports = results.flatMap( result => result.countedVotes.filter( vote => !vote.ratings.rules!.level ).map( vote => `${result.game.name} od ${vote.voter.name}` ) )
if (reports.length) console.log( `${COLORS.warning} [!] ${COLORS.reset} Zgłoszenia naruszenia zasad (nie obniżają wyniku, dopóki nie dopiszesz gry do CONFIRMED_VIOLATIONS): ${reports.join( `, ` )}` )

const overBonusLimit = countedVoters.filter( voter => (voter.votes.bonus?.t1 ?? []).length > MAX_BONUSES )
if (overBonusLimit.length) console.log( `${COLORS.warning} [!] ${COLORS.reset} Ponad ${MAX_BONUSES} wyróżnienia: ${overBonusLimit.map( voter => voter.name ).join( `, ` )}` )

if (isStatus) {
  for (const voter of jam.voters.toSorted( (a, b) => a.name.localeCompare( b.name ) )) printVoterStatus( voter, jam.games )
  process.exit()
}

if (isFull) {
  for (const result of rankedResults) {
    const place = findPlace( result.score, scores )
    const placeColor = PLACE_COLORS[ place - 1 ] ?? COLORS.game

    console.log( `\n${placeColor}${COLORS.bold}${MEDALS[ place - 1 ] ?? `  `} MIEJSCE ${place} | GRA #${result.game.id}: "${COLORS.title}${result.game.name}${COLORS.reset}${placeColor}${COLORS.bold}"${COLORS.reset}` )
    console.log( `${COLORS.gray}Autor: ${result.game.author}${COLORS.reset}` )
    console.log( `${placeColor}${`-`.repeat( 105 )}${COLORS.reset}` )

    for (const vote of result.votes) {
      const textColor = vote.isSelf ? COLORS.gray : ``

      console.log( vote.isSelf ? `  ${COLORS.gray}${vote.voter.name} [GŁOS WŁASNY]${COLORS.reset}` : `  ${COLORS.voter}${vote.voter.name}${COLORS.reset}` )

      for (const [ category, weight ] of Object.entries( QUALITY_WEIGHTS )) {
        const rating = vote.ratings[ category ]!
        const points = scoreQuality( rating, category )
        const calculation = !rating.level ? `0` : `(${rating.level * LEVEL_POINTS} + ${formatNumber( measurePositionBonus( rating, category ) * LEVEL_POINTS )}) × ${weight}`

        printRatingLine( category, rating, calculation, `${textColor || COLORS.points}${`${Math.round( points )}`.padStart( 7 )} pkt${COLORS.reset}`, vote.isSelf )
      }

      const theme = vote.ratings.theme!
      const themeCalculation = !POSITION_STEPS.theme || !theme.level ? `${theme.level}` : `${theme.level} + ${formatNumber( measurePositionBonus( theme, `theme` ) )} = ${formatNumber( measureRating( theme, `theme` ) )}`
      printRatingLine( `theme`, theme, themeCalculation, `${textColor || COLORS.factor}${`× ${formatNumber( vote.themeFactor )}`.padStart( 7 )}${COLORS.reset}`, vote.isSelf )

      const rules = vote.ratings.rules!
      const isReport = !rules.level
      const rulesCalculation = isReport ? `zgłoszenie` : !POSITION_STEPS.rules ? `${rules.level}` : `${rules.level} + ${formatNumber( measurePositionBonus( rules, `rules` ) )}`
      const rulesNote = !isReport ? `` : ` ${COLORS.warning} [!] ${result.violationFactor === 1 ? `niepotwierdzone` : `potwierdzone`} ${COLORS.reset}`
      printRatingLine( `rules`, rules, rulesCalculation, `${textColor || COLORS.factor}${`× ${formatNumber( vote.rulesFactor )}`.padStart( 7 )}${COLORS.reset}${rulesNote}`, vote.isSelf )

      const sumColor = textColor || COLORS.gold
      const sumCalculation = `${Math.round( vote.quality )} × ${formatNumber( vote.themeFactor )} × ${formatNumber( vote.rulesFactor )}`.padEnd( COLUMN_WIDTHS.calculation )
      const sumValue = `${Math.round( vote.points )}`.padStart( 7 )
      const selfNote = vote.isSelf ? ` [NIE WLICZONO]` : ``
      console.log( `    ${textColor || COLORS.voter}Σ${COLORS.reset} ${` `.repeat( COLUMN_WIDTHS.category + COLUMN_WIDTHS.rating + 3 )} | ${sumColor}${sumCalculation}${COLORS.reset} = ${sumColor}${sumValue} pkt${COLORS.reset}${COLORS.gray}  (stary wzór: ${Math.round( vote.oldPoints )})${selfNote}${COLORS.reset}\n` )
    }

    const sum = result.countedVotes.map( vote => Math.round( vote.points ) ).join( ` + ` )
    const total = result.violationFactor === 1 ? sum : `(${sum}) × naruszenie ${result.violationFactor}`
    const totalLine = ` WYNIK: ${total} = ${result.score} pkt `
    const oldLine = ` stary wzór: ${result.oldScore} pkt, miejsce ${findPlace( result.oldScore, oldScores )}`

    console.log( `${COLORS.bold}${placeColor}+${`-`.repeat( totalLine.length + 2 )}+${COLORS.reset}` )
    console.log( `${COLORS.bold}${placeColor}| ${totalLine} |${COLORS.reset}${COLORS.gray}${oldLine}${COLORS.reset}` )
    console.log( `${COLORS.bold}${placeColor}+${`-`.repeat( totalLine.length + 2 )}+${COLORS.reset}\n` )
  }
}

console.log( `\nRanking` )
console.table( rankedResults.map( result => ({
  "Miejsce": findPlace( result.score, scores ),
  "Gra": result.game.name,
  "Autor": result.game.author,
  "Śr. temat": result.averageTheme.toFixed( 2 ),
  "Wynik": result.score,
  "Stary wynik": result.oldScore,
  "Stare miejsce": findPlace( result.oldScore, oldScores ),
}) ) )

console.log( `\nSympatie i antypatie głosujących` )
console.table( countedVoters.map( voter => {
  const given = results.flatMap( result => result.countedVotes.filter( vote => vote.voter === voter ).map( vote => ({ name:result.game.name, points:Math.round( vote.points ) }) ) )
  const sorted = given.toSorted( (a, b) => b.points - a.points )
  const best = sorted[ 0 ]
  const worst = sorted.at( -1 )

  return {
    "Głosujący": voter.name,
    "Najwyższa ocena": best && `${best.name} (${best.points})`,
    "Najniższa ocena": worst && `${worst.name} (${worst.points})`,
    "Rozpiętość": best && worst ? best.points - worst.points : 0,
  }
} ) )

if (!isFull) console.log( `\nSzczegóły każdej gry: --full` )

function loadJamFromDb() {
  const jamNumber = Number( readJamNumber() )
  if (!jamNumber) exitWithError( `Missing the jam number`, USAGE )

  const dbPath = readOption( `--db` ) ?? `db.sqlite`
  const db = new Database( dbPath, { readonly:true } )

  const edition = db.query( `SELECT theme FROM jamEditions WHERE number = ?` ).get( jamNumber ) as Pick<Jam, `theme`> | null
  if (!edition) exitWithError( `CactuJam #${jamNumber} is not in ${dbPath}` )

  const games = db.query( `
    SELECT CAST(g.id AS TEXT) AS id, g.name, a.name AS author
    FROM jamGames g
    JOIN accounts a ON a.id = g.authorAccountId
    WHERE g.editionNumber = ?
    ORDER BY g.createdAt, g.id
  ` ).all( jamNumber ) as Game[]

  const voteRows = db.query( `
    SELECT a.name, v.votesJson, v.updatedAt
    FROM jamVotes v
    JOIN accounts a ON a.id = v.accountId
    WHERE v.editionNumber = ?
  ` ).all( jamNumber ) as VoteRow[]

  // SQLite's CURRENT_TIMESTAMP: UTC, without the zone
  const voters = voteRows.map( row => ({ name:row.name, votes:JSON.parse( row.votesJson ) as Votes, updatedAt:`${row.updatedAt.replace( ` `, `T` )}Z` }) )

  return { number:jamNumber, theme:edition.theme, games, voters }
}

/** The jam from the backend's API: the jam, its games and everyone's votes (`GET /api/v1/gamejams/:number/votes`, `gamejams.manage`) */
async function loadJamFromApi() {
  const apiKey = process.env.CACTU_API_KEY
  if (!apiKey) exitWithError( `Missing CACTU_API_KEY`, `Set it to an API key of the backend's \`tools\` account` )

  const option = readOption( `--api` )
  const origin = option?.startsWith( `http` ) ? option : DEFAULT_API_ORIGIN

  const fetchApi = async <Body>(path:string) => {
    const response = await fetch( `${origin}/api/v1/gamejams/${path}`, { headers:{ Authorization:`Bearer ${apiKey}` } } )
      .catch( error => exitWithError( `Cannot reach ${origin}`, error.message ) )
    if (!response.ok) exitWithError( `GET /api/v1/gamejams/${path} answered ${response.status}`, await response.text() )

    return response.json() as Promise<Body>
  }

  const { gamejam } = await fetchApi<{ gamejam: null | Pick<Jam, `number` | `theme`> }>( readJamNumber() ?? `@current` )
  if (!gamejam) exitWithError( `No current CactuJam at ${origin}` )

  const [ { games }, { voters } ] = await Promise.all([
    fetchApi<{ games: ApiGame[] }>( `${gamejam.number}/games` ),
    fetchApi<{ voters: ApiVoter[] }>( `${gamejam.number}/votes` ),
  ])

  return {
    number: gamejam.number,
    theme: gamejam.theme,
    games: games.map( game => ({ id:game.id, name:game.name, author:game.author.name }) ),
    voters: voters.map( voter => ({ name:voter.account.name, votes:voter.votes, updatedAt:voter.updatedAt }) ),
  }
}

function readJamNumber() {
  return Bun.argv.slice( 2 ).find( arg => /^\d+$/.test( arg ) )
}

function readOption( name:string ) {
  const index = Bun.argv.indexOf( name )
  if (index === -1) return undefined

  return Bun.argv[ index + 1 ]
}

/** The game's rating in the category, or null when it is not rated there; a level above the category's highest is an error */
function findRating( votes:Votes, category:string, gameId:string ) {
  for (const [ tier, gameIds ] of Object.entries( votes[ category ] ?? {} )) {
    const position = gameIds.indexOf( gameId )
    if (position === -1) continue
    if (tier === `uncategorised`) return null

    const level = Number( tier.slice( 1 ) )
    const highestLevel = categories.find( known => known.name === category )?.highestValue ?? 0
    if (level > highestLevel) exitWithError( `${category} ${tier} is above the highest level (t${highestLevel})`, `Game ${gameId}` )

    return { level, position, levelSize:gameIds.length }
  }

  return null
}

/** The rating's level raised by its place within the level */
function measureRating( rating:Rating, category:string ) {
  return rating.level + measurePositionBonus( rating, category )
}

/** Of a level, for the rating's place within its level; none at level 0 */
function measurePositionBonus( { level, position }:Rating, category:string ) {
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

/** The voter's ratings in every category, the highest level first and the higher rated first within a level, and what they have not rated */
function printVoterStatus( voter:Voter, games:Game[] ) {
  const gamesById = new Map( games.map( game => [ game.id, game ] ) )
  const ratedCount = categories.reduce( (sum, category) => sum + games.filter( game => findRating( voter.votes, category.name, game.id ) ).length, 0 )
  const ratingCount = games.length * categories.length
  const formatGame = (game:Game) => game.author === voter.name ? `${COLORS.gray}${game.name} (własna)${COLORS.reset}` : game.name

  const state = ratedCount === ratingCount ? `${COLORS.points}głos ważny` : `${COLORS.warning} brakuje ${ratingCount - ratedCount} z ${ratingCount} ocen `
  const updatedAt = !voter.updatedAt ? `` : `  ${COLORS.gray}zmiana: ${new Date( voter.updatedAt ).toLocaleString( `pl-PL` )}`

  console.log( `\n${COLORS.voter}${COLORS.bold}${voter.name}${COLORS.reset}  ${state}${COLORS.reset}${updatedAt}${COLORS.reset}` )

  for (const category of categories) {
    const levels = Array.from( { length:category.highestValue + 1 }, (_, index) => category.highestValue - index )
    const tiers = levels.map( level => {
      const names = (voter.votes[ category.name ]?.[ `t${level}` ] ?? []).toReversed().flatMap( id => gamesById.get( id ) ?? [] ).map( formatGame )
      return `${COLORS.gray}${level}:${COLORS.reset} ${names.join( `, ` ) || `—`}`
    } )

    const unrated = games.filter( game => !findRating( voter.votes, category.name, game.id ) )
    const unratedNote = !unrated.length ? `` : `  ${COLORS.warning} bez oceny: ${unrated.map( game => game.name ).join( `, ` )} ${COLORS.reset}`

    console.log( `    - ${COLORS.category}${(CATEGORY_NAMES[ category.name ] ?? category.name).padEnd( COLUMN_WIDTHS.category )}${COLORS.reset} : ${tiers.join( `  ${COLORS.gray}|${COLORS.reset}  ` )}${unratedNote}` )
  }
}

function formatNumber( value:number ) {
  return `${Math.round( value * 100 ) / 100}`
}

function printRatingLine( category:string, rating:Rating, calculation:string, value:string, isSelf:boolean ) {
  const highestLevel = categories.find( known => known.name === category )?.highestValue
  const isHighest = rating.level === highestLevel
  const isPerfect = isHighest && rating.position === rating.levelSize - 1

  const tierColor = isSelf ? COLORS.gray : isPerfect ? COLORS.perfect : isHighest ? COLORS.maxTier : !rating.level && category !== `bonus` ? COLORS.zero : ``
  const scale = `${rating.level}/${highestLevel}`
  const tier = !rating.level || !POSITION_STEPS[ category ] ? scale : `${scale} (poz. ${rating.position + 1}/${rating.levelSize})`

  console.log( `    - ${isSelf ? COLORS.gray : COLORS.category}${CATEGORY_NAMES[ category ]!.padEnd( COLUMN_WIDTHS.category )}${COLORS.reset} : ${tierColor}${tier.padEnd( COLUMN_WIDTHS.rating )}${COLORS.reset} | ${isSelf ? COLORS.gray : COLORS.calculation}${calculation.padEnd( COLUMN_WIDTHS.calculation )}${COLORS.reset} = ${value}` )
}

/** The factor of a rating from the factors of its whole levels: linear between them, and past the highest one */
function interpolateFactor( factors:number[], rating:number ) {
  const lowerLevel = Math.min( Math.floor( rating ), factors.length - 2 )
  const lowerFactor = factors[ lowerLevel ]!
  const upperFactor = factors[ lowerLevel + 1 ]!

  return lowerFactor + (upperFactor - lowerFactor) * (rating - lowerLevel)
}
