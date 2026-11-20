/// <reference types="bun" />

/*
  The results of a CactuJam: `bun tools/calcVotes.ts <jamNumber> [--full] [--db <path>]`, run from backend/. Reads the jam's
  votes (`jamVotes`), games (`jamGames`) and accounts from the database pulled by `tools/_pull-db.sh` (`db.sqlite`), read-only
*/

import { Database } from "bun:sqlite"

const showFullLog = Bun.argv.includes( `--full` ) || Bun.argv.includes( `-f` )
const dbPathIndex = Bun.argv.indexOf( `--db` )
const dbPath = dbPathIndex > 0 ? Bun.argv[ dbPathIndex + 1 ] : `db.sqlite`

const jamNumber = Number( Bun.argv.slice( 2 ).find( arg => /^\d+$/.test( arg ) ) )
if (!jamNumber) throw new Error( `Usage: bun tools/calcVotes.ts <jamNumber> [--full] [--db <path>]` )

const db = new Database( dbPath, { readonly:true } )

const jam = db.query( `SELECT theme FROM jamEditions WHERE number = ?` ).get( jamNumber ) as { theme: string } | null
if (!jam) throw new Error( `CactuJam #${jamNumber} is not in ${dbPath}` )

const jamTheme = jam.theme

type Scale1 = { uncategorised: string[], t0: string[], t1: string[] }
type Scale2 = Scale1 & { t2: string[] }
type Scale5 = Scale2 & { t3: string[], t4: string[], t5: string[] }

type UserVotes = {
  username: string
  theme: Scale2
  readability: Scale5
  impressions: Scale5
  rules: Scale2
  realisation: Scale5
  bonus: Scale1
}


/*\
 *
\*/


const votes = (db.query( `
  SELECT a.name AS username, v.votesJson
  FROM jamVotes v
  JOIN accounts a ON a.id = v.accountId
  WHERE v.editionNumber = ?
` ).all( jamNumber ) as { username: string, votesJson: string }[])
  .map( userVotes => ({ username:userVotes.username, ...JSON.parse( userVotes.votesJson ) }) as UserVotes )

const games = db.query( `
  SELECT g.id, g.name, a.name AS userName
  FROM jamGames g
  JOIN accounts a ON a.id = g.authorAccountId
  WHERE g.editionNumber = ?
` ).all( jamNumber ) as { id: number, name: string, userName: string }[]

/** A vote by a game's author is a self-vote */
const WORKS:Record<string, { name: string, userName: string }> = Object.fromEntries( games.map( game => [ `${game.id}`, { name:game.name, userName:game.userName } ] ) )

// console.log( votes )


/*\
 *
\*/


type ResultMap = {
  [workId:string]: {
    [username:string]: {
      [category:string]: { tier: string, order: number }
    }
  }
};

interface VoteCategory {
  [key:string]: string[]
}

const TIER_DOWNGRADE_MAP:Record<string, string> = {
  t5: `t4`,
  t4: `t3`,
  t3: `t2`,
  t2: `t1`,
  t1: `t0`,
  t0: `t0`,
  uncategorised: `uncategorised`,
}

function transformVotes( data:UserVotes[] ): ResultMap {
  const result:ResultMap = {}

  for (const workId of Object.keys( WORKS )) result[ workId ] = {}

  data.forEach( user => {
    const { username, ...categories } = user

    Object.entries( categories ).forEach( ([ catName, levels ]) => {
      Object.entries( levels as VoteCategory ).forEach( ([ levelName, workIds ]) => {
        workIds.forEach( (workId, index) => {
          if (!result[ workId ]) return

          result[ workId ][ username ] ??= {}
          result[ workId ][ username ][ catName ] = { tier:levelName, order:index + 1 }
        } )
      } )
    } )
  } )

  return result
}

const finalData = transformVotes( votes )

// console.log( votes )
// console.log( JSON.stringify( votes, null, 2 ) )


/*\
 *
\*/


const CATEGORY_WEIGHTS:Record<string, number> = {
  theme: 5,
  impressions: 2.5,
  realisation: 2,
  rules: 5,
  readability: 1,
  bonus: 5,
}

const TIER_POINTS:Record<string, number> = {
  t5: -1,
  t4: 80,
  t3: 60,
  t2: 40,
  t1: 20,
  t0: 0,
  uncategorised: 0,
}

const CAT_LIMITS:Record<string, string> = {
  theme: `t2`,
  impressions: `t4`,
  realisation: `t4`,
  readability: `t2`,
  rules: `t2`,
  bonus: `t1`,
}

const STEP_BONUS = 2

const colors = {
  reset: `\x1b[0m`,
  bold: `\x1b[1m`,
  gold: `\x1b[38;2;255;215;0m`,       // Złoty dla sum końcowych
  silver: `\x1b[38;2;192;192;192m`,   // Srebrny
  bronze: `\x1b[38;2;205;127;50m`,    // Brązowy
  workHeader: `\x1b[38;2;255;170;0m`,
  userHeader: `\x1b[38;2;0;255;255m`,
  category: `\x1b[38;2;140;140;140m`,
  points: `\x1b[38;2;0;255;127m`,     // Jasna zieleń dla cząstkowych
  calc: `\x1b[38;2;100;100;100m`,     // Bardzo ciemny szary dla wzorów
  rank1: `\x1b[48;2;255;215;0;38;2;0;0;0m`, // Czarny na złotym tle
  gray: `\x1b[38;2;100;100;100m`,
  selfVote: `\x1b[38;2;150;100;100m`, // Przygaszony czerwony dla self-vota
  title: `\x1b[38;2;255;255;255;1m`,   // Jasny biały dla tytułów
  warning: `\x1b[48;2;255;0;0;38;2;255;255;255;1m`, // Biały tekst na czerwonym tle
  zero: `\x1b[38;2;255;255;255;1m`,
  maxTier: `\x1b[38;2;255;215;0;1m`,  // Złoty dla najwyższego wiersza
  perfect: `\x1b[38;2;255;0;255;1m`, // Magenta Bold dla Max Tier + Max Pos
  posBonus: `\x1b[38;2;0;255;255m`,   // Cyjan dla pozycji z bonusem (>1)
}

const precision = 0

function calculateScores( finalData:ResultMap ) {
  const scoreboard:Record<string, number> = {}

  Object.entries( finalData ).forEach( ([ workId, users ]) => {
    let totalScore = 0
    const authorName = WORKS[ workId ]?.userName

    Object.entries( users ).forEach( ([ voterName, categories ]) => {
      // 1. Wykluczenie głosów na siebie
      if (voterName === authorName) return

      Object.entries( categories ).forEach( ([ catName, vote ]) => {
        // 2. Obsługa zakazanych i pustych poziomów
        if (vote.tier === `t5`) throw new Error( `BŁĄD: t5 u ${voterName} w pracy ${workId}` )
        if (vote.tier === `uncategorised`) return

        const weight = CATEGORY_WEIGHTS[ catName ] ?? 1.0
        const basePoints = TIER_POINTS[ vote.tier ] ?? 0

        // 3. Logika (order - 1) oraz t0 = 0
        const stepMultiplier = vote.order - 1
        const points = basePoints === 0 ? 0 : (basePoints + (stepMultiplier * STEP_BONUS)) * weight

        totalScore += points
      } )
    } )

    scoreboard[ workId ] = Math.round( totalScore * 100 ) / 100
  } )

  // 4. Generowanie rankingu z danymi z WORKS
  const ranking = Object.entries( scoreboard )
    .sort( ([ , a ], [ , b ]) => b - a )
    .map( ([ id, score ], index) => ({
      rank: index + 1,
      id: id,
      author: WORKS[ id ]?.userName || `Unknown`,
      work: WORKS[ id ]?.name || `Unknown`,
      totalPoints: score,
    }) )

  console.log( `\n${colors.bold}--- TABELA WYNIKÓW (SZYBKI PODGLĄD) ---${colors.reset}` )
  console.table( ranking )
}

function displaySortedRankingLog( finalData:ResultMap ) {
  // 1. Obliczenia do rankingu (Logika sumowania TOTAL)
  const workScores = Object.entries( finalData ).map( ([ workId, users ]) => {
    let totalScore = 0 // To jest suma brana do rankingu
    const authorName = WORKS[ workId ]?.userName

    Object.entries( users ).forEach( ([ voterName, userCats ]) => {
      // Omijamy autora PRZY DODAWANIU DO TOTAL
      const isAuthor = voterName === authorName

      Object.entries( userCats ).forEach( ([ catName, vote ]) => {
        if (vote.tier === `t5`) throw new Error( `BŁĄD t5 u ${voterName}!` )
        if (vote.tier === `uncategorised`) return

        const weight = CATEGORY_WEIGHTS[ catName ] ?? 1.0
        const basePoints = TIER_POINTS[ vote.tier ] ?? 0
        const stepMultiplier = vote.order - 1
        const points = basePoints === 0 ? 0 : (basePoints + (stepMultiplier * STEP_BONUS)) * weight

        // Dodajemy do ogólnej sumy tylko jeśli to NIE jest autor
        if (!isAuthor) {
          totalScore += points
        }
      } )
    } )
    return { workId, total:totalScore, users, authorName }
  } )

  workScores.sort( (a, b) => b.total - a.total )

  console.log( `\n${colors.bold}${`=`.repeat( 115 )}${colors.reset}` )
  console.log( `${colors.bold}RANKING KOŃCOWY: "${colors.title}CactuJam #${jamNumber}: ${jamTheme}${colors.reset}${colors.bold}" (Korekta: t0=0pkt, No-t5, Step-0-based)${colors.reset}` )
  console.log( `${colors.bold}${`=`.repeat( 115 )}${colors.reset}` )

  workScores.forEach( (work, index) => {
    const rank = index + 1
    const workInfo = WORKS[ work.workId ]
    const rankColor = rank === 1 ? colors.gold : rank === 2 ? colors.silver : rank === 3 ? colors.bronze : colors.workHeader

    console.log( `\n${rankColor}${colors.bold}${rank === 1 ? `🥇` : rank === 2 ? `🥈` : rank === 3 ? `🥉` : `  `} MIEJSCE ${rank} | PRACA #${work.workId}: "${colors.title}${workInfo.name}${colors.reset}${rankColor}"${colors.reset}` )
    console.log( `${colors.gray}Autor: ${workInfo.userName}${colors.reset}` )
    console.log( `${rankColor}${`-`.repeat( 105 )}${colors.reset}` )

    Object.entries( work.users ).forEach( ([ username, categories ]) => {
      const isSelfVote = username === work.authorName
      let userSubtotal = 0

      // Nagłówek użytkownika
      const userLabel = isSelfVote ? `[SELF-VOTE] ${username}` : username
      console.log( `  ${isSelfVote ? colors.gray : colors.userHeader}${userLabel}${colors.reset}` )

      Object.entries( categories ).forEach( ([ catName, vote ]) => {
        if (vote.tier === `uncategorised`) return

        const weight = CATEGORY_WEIGHTS[ catName ] ?? 1.0
        const basePoints = TIER_POINTS[ vote.tier ] ?? 0
        const stepMultiplier = vote.order - 1
        const points = basePoints === 0 ? 0 : (basePoints + (stepMultiplier * STEP_BONUS)) * weight
        if (!isSelfVote) userSubtotal += points

        // --- Logika Perfect Score (Max Tier + Max Pos) ---
        const isMaxTier = vote.tier === CAT_LIMITS[ catName ]
        const rawUser = votes.find( u => u.username === username )
        const tierArray = (rawUser as undefined | Record<string, Record<string, string[]>>)?.[ catName ]?.[ vote.tier ]
        const isLastInTier = tierArray && vote.order === tierArray.length

        // Budujemy stringi BEZ kolorów do wyrównania
        const rawTierStr = `${vote.tier} (pos:${vote.order})`
        const calcContent = basePoints === 0 ? `0` : `(${basePoints}+${stepMultiplier * STEP_BONUS}) * ${weight.toFixed( 1 )}`

        // Nakładamy kolory na gotowe fragmenty
        const catPart = `${isSelfVote ? colors.gray : colors.category}${catName.padEnd( 12 )}${colors.reset}`

        let tierColor = isSelfVote ? colors.gray : colors.reset
        if (!isSelfVote && isMaxTier) tierColor = isLastInTier ? colors.perfect : colors.maxTier
        else if (!isSelfVote && vote.tier === `t0`) tierColor = colors.zero
        const tierPart = `${tierColor}${rawTierStr.padEnd( 15 )}${colors.reset}`

        const calcColor = basePoints === 0 ? colors.zero : colors.calc
        const calcPart = `${calcColor}${calcContent.padEnd( 25 )}${colors.reset}`

        const pointsPart = isSelfVote
          ? `${colors.gray}${points.toFixed( precision ).padStart( 7 )} (self)${colors.reset}`
          : `${colors.points}${points.toFixed( precision ).padStart( 7 )} pkt${colors.reset}`

        const alert = (catName === `rules` && vote.tier === `t0`)
          ? ` ${colors.warning} [!] ${colors.reset}` : ``

        // Wyświetlamy linię z precyzyjnym odstępem
        console.log( `    - ${catPart} : ${tierPart} | ${calcPart} = ${pointsPart}${alert}` )
      } )

      // Wyświetlanie sumy - przesunięte tak, by "=" było pod "=" z linii powyżej
      const totalVal = userSubtotal.toFixed( precision ).padStart( 7 )
      const totalCol = isSelfVote ? colors.gray : colors.gold
      const selfNote = isSelfVote ? `${colors.gray} [NIE WLICZONO]${colors.reset}` : ``

      // Magiczna liczba spacji (ok. 58-60), by trafić w kolumnę sumy
      console.log( ` `.padEnd( 59 ) + `    ${isSelfVote ? colors.gray : colors.userHeader}Σ =${colors.reset} ${totalCol}${totalVal} pkt${colors.reset}${selfNote}\n` )
    } )

    const totalLine = ` FINAL SCORE: ${work.total.toFixed( precision )} pkt `
    console.log( `${colors.bold}${rankColor}+${`-`.repeat( totalLine.length + 2 )}+${colors.reset}` )
    console.log( `${colors.bold}${rankColor}| ${totalLine} |${colors.reset}` )
    console.log( `${colors.bold}${rankColor}+${`-`.repeat( totalLine.length + 2 )}+${colors.reset}\n\n` )
  } )
}

function displayVoterExtremes( finalData:ResultMap ) {
  const voterStats:Record<string, { workId: string, score: number }[]> = {}

  Object.entries( finalData ).forEach( ([ workId, users ]) => {
    const authorName = WORKS[ workId ]?.userName

    Object.entries( users ).forEach( ([ voterName, categories ]) => {
      if (voterName === authorName) return

      let userScoreForWork = 0
      Object.entries( categories ).forEach( ([ catName, vote ]) => {
        if (vote.tier === `uncategorised`) return

        const weight = CATEGORY_WEIGHTS[ catName ] ?? 1.0
        const basePoints = TIER_POINTS[ vote.tier ] ?? 0
        const stepMultiplier = vote.order - 1
        const points = basePoints === 0 ? 0 : (basePoints + (stepMultiplier * STEP_BONUS)) * weight
        userScoreForWork += points
      } )

      voterStats[ voterName ] ??= []
      voterStats[ voterName ].push({ workId, score:userScoreForWork })
    } )
  } )

  console.log( `\n${colors.bold}--- SYMPATIE I ANTYPATIE SĘDZIÓW (Bez głosów własnych)${colors.reset}` )

  const tableData = Object.entries( voterStats ).map( ([ voter, votesCast ]) => {
    const sorted = [ ...votesCast ].sort( (a, b) => b.score - a.score )
    const best = sorted[ 0 ]
    const worst = sorted[ sorted.length - 1 ]

    return {
      "Głosujący": voter,
      "Najwyższa ocena": `${WORKS[ best.workId ].userName} (${best.score.toFixed( precision )} pkt)`,
      "Najniższa ocena": `${WORKS[ worst.workId ].userName} (${worst.score.toFixed( precision )} pkt)`,
      "Rozpiętość": (best.score - worst.score).toFixed( precision ),
    }
  } )

  console.table( tableData )
}

// Uruchomienie szczegółowego logu
calculateScores( finalData )
if (showFullLog) displaySortedRankingLog( finalData )
displayVoterExtremes( finalData )

if (!showFullLog) console.log( `\n${colors.gray}Podpowiedź: Użyj 'bun run skrypt.ts --full', aby zobaczyć szczegółowe obliczenia.${colors.reset}` )
