/// <reference types="bun" />

/*
  The results of a CactuJam, run from backend/:
    bun tools/calcVotes.ts <jamNumber> [--full] [--db <path>]   the jam from the database pulled by `tools/_pull-db.sh`, read-only
    bun tools/calcVotes.ts --api [origin] [jamNumber] [--full]  the jam live from the backend (default http://localhost:3001, the
                                                                current jam without a number); needs CACTU_API_KEY of the `tools` account
    bun tools/calcVotes.ts --votes <path> [--full]              a jam from a JSON file (`Jam`), e.g. `tools/votesSample.json`
  With --status (-s), instead of the results: every voter's ratings in every category, and the games they have not rated yet

  The scoring is `calculateResults` (`@fet/games/results`), the same as the site's results view; the old formula is shown for comparison
*/

import { Database } from "bun:sqlite"
import { LEVEL_POINTS, MAX_BONUSES, POSITION_STEPS, QUALITY_WEIGHTS, calculateResults, findRating, measurePositionBonus, measureRating, type Rating, type ViolationKind } from "@fet/games/results"
import { categories } from "@fet/games/categories"
import exitWithError from "./lib/exitWithError"
import type { AccountVotes } from "@fet/games/votes"
import type { GameId } from "@fet/games/games"

/** Category → rating level (`t<level>`) → game ids, the lowest rated first */
type Votes = AccountVotes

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

/** Game id → the kind of its confirmed rules violation (`VIOLATION_FACTORS`) */
const CONFIRMED_VIOLATIONS:Record<string, ViolationKind> = {}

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

const games = jam.games.map( game => ({ ...game, id:game.id as GameId, authorId:game.author }) )
const voters = jam.voters.map( voter => ({ ...voter, id:voter.name }) )
const { countedVoters, skippedVoters, ranking, reports, overBonusLimit } = calculateResults( games, voters, CONFIRMED_VIOLATIONS )

console.log( `\n${COLORS.bold}CactuJam #${jam.number}: ${COLORS.title}${jam.theme}${COLORS.reset}` )
console.log( `Policzone głosy: ${countedVoters.length} (${countedVoters.map( voter => voter.name ).join( `, ` )})` )
if (skippedVoters.length) console.log( `${COLORS.warning} Pominięte, niepełne: ${skippedVoters.map( voter => voter.name ).join( `, ` )} ${COLORS.reset}` )

if (reports.length) console.log( `${COLORS.warning} [!] ${COLORS.reset} Zgłoszenia naruszenia zasad (każde obniża głos zgłaszającego; potwierdzone w CONFIRMED_VIOLATIONS obniża wynik całej gry): ${reports.map( report => `${report.game.name} od ${report.voter.name}` ).join( `, ` )}` )

if (overBonusLimit.length) console.log( `${COLORS.warning} [!] ${COLORS.reset} Ponad ${MAX_BONUSES} wyróżnienia: ${overBonusLimit.map( voter => voter.name ).join( `, ` )}` )

if (isStatus) {
  for (const voter of jam.voters.toSorted( (a, b) => a.name.localeCompare( b.name ) )) printVoterStatus( voter, jam.games )
  process.exit()
}

if (isFull) {
  for (const result of ranking) {
    const { place } = result
    const placeColor = PLACE_COLORS[ place - 1 ] ?? COLORS.game

    console.log( `\n${placeColor}${COLORS.bold}${MEDALS[ place - 1 ] ?? `  `} MIEJSCE ${place} | GRA #${result.game.id}: "${COLORS.title}${result.game.name}${COLORS.reset}${placeColor}${COLORS.bold}"${COLORS.reset}` )
    console.log( `${COLORS.gray}Autor: ${result.game.author}${COLORS.reset}` )
    console.log( `${placeColor}${`-`.repeat( 105 )}${COLORS.reset}` )

    for (const vote of result.votes) {
      const textColor = vote.isSelf ? COLORS.gray : ``

      console.log( vote.isSelf ? `  ${COLORS.gray}${vote.voter.name} [GŁOS WŁASNY]${COLORS.reset}` : `  ${COLORS.voter}${vote.voter.name}${COLORS.reset}` )

      for (const [ category, weight ] of Object.entries( QUALITY_WEIGHTS )) {
        const rating = vote.ratings[ category ]!
        const points = vote.qualityPoints[ category ]!
        const calculation = !rating.level ? `0` : `(${rating.level * LEVEL_POINTS} + ${formatNumber( measurePositionBonus( rating, category ) * LEVEL_POINTS )}) × ${weight}`

        printRatingLine( category, rating, calculation, `${textColor || COLORS.points}${`${Math.round( points )}`.padStart( 7 )} pkt${COLORS.reset}`, vote.isSelf )
      }

      const theme = vote.ratings.theme!
      const themeCalculation = !POSITION_STEPS.theme || !theme.level ? `${theme.level}` : `${theme.level} + ${formatNumber( measurePositionBonus( theme, `theme` ) )} = ${formatNumber( measureRating( theme, `theme` ) )}`
      printRatingLine( `theme`, theme, themeCalculation, `${textColor || COLORS.factor}${`× ${formatNumber( vote.factors.theme )}`.padStart( 7 )}${COLORS.reset}`, vote.isSelf )

      const rules = vote.ratings.rules!
      const { isReport } = vote
      const rulesCalculation = isReport ? `zgłoszenie` : !POSITION_STEPS.rules ? `${rules.level}` : `${rules.level} + ${formatNumber( measurePositionBonus( rules, `rules` ) )}`
      const rulesNote = !isReport ? `` : ` ${COLORS.warning} [!] ${!result.violation ? `niepotwierdzone` : `potwierdzone`} ${COLORS.reset}`
      printRatingLine( `rules`, rules, rulesCalculation, `${textColor || COLORS.factor}${`× ${formatNumber( vote.factors.rules )}`.padStart( 7 )}${COLORS.reset}${rulesNote}`, vote.isSelf )

      const sumColor = textColor || COLORS.gold
      const sumCalculation = `${Math.round( vote.quality )} × ${formatNumber( vote.factors.theme )} × ${formatNumber( vote.factors.rules )}`.padEnd( COLUMN_WIDTHS.calculation )
      const sumValue = `${Math.round( vote.points )}`.padStart( 7 )
      const selfNote = vote.isSelf ? ` [NIE WLICZONO]` : ``
      console.log( `    ${textColor || COLORS.voter}Σ${COLORS.reset} ${` `.repeat( COLUMN_WIDTHS.category + COLUMN_WIDTHS.rating + 3 )} | ${sumColor}${sumCalculation}${COLORS.reset} = ${sumColor}${sumValue} pkt${COLORS.reset}${COLORS.gray}  (stary wzór: ${Math.round( vote.oldPoints )})${selfNote}${COLORS.reset}\n` )
    }

    const sum = result.countedVotes.map( vote => Math.round( vote.points ) ).join( ` + ` )
    const total = !result.violation ? sum : `(${sum}) × naruszenie ${result.violationFactor}`
    const totalLine = ` WYNIK: ${total} = ${result.score} pkt `
    const oldLine = ` stary wzór: ${result.oldScore} pkt, miejsce ${result.oldPlace}`

    console.log( `${COLORS.bold}${placeColor}+${`-`.repeat( totalLine.length + 2 )}+${COLORS.reset}` )
    console.log( `${COLORS.bold}${placeColor}| ${totalLine} |${COLORS.reset}${COLORS.gray}${oldLine}${COLORS.reset}` )
    console.log( `${COLORS.bold}${placeColor}+${`-`.repeat( totalLine.length + 2 )}+${COLORS.reset}\n` )
  }
}

console.log( `\nRanking` )
console.table( ranking.map( result => ({
  "Miejsce": result.place,
  "Gra": result.game.name,
  "Autor": result.game.author,
  "Śr. temat": result.averageTheme.toFixed( 2 ),
  "Wynik": result.score,
  "Stary wynik": result.oldScore,
  "Stare miejsce": result.oldPlace,
}) ) )

console.log( `\nSympatie i antypatie głosujących` )
console.table( countedVoters.map( voter => {
  const given = ranking.flatMap( result => result.countedVotes.filter( vote => vote.voter === voter ).map( vote => ({ name:result.game.name, points:Math.round( vote.points ) }) ) )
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
