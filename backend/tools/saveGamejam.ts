/// <reference types="bun" />

/*
  Saves the current CactuJam and its games through the backend: the jam (PUT /api/v1/gamejams/:number), then its whole list of
  games (PUT /api/v1/gamejams/:number/games), then the thumbnails that changed (PUT /api/v1/gamejams/:number/games/:slug/thumbnail).
  Every run sends the jam and the list. The list is the truth: a game is found by its slug and saved over (keeping its id, so its
  votes and comments), a new game is added at the end of the site's list (games added together in the list's order), and a game
  removed from the list is deleted (its votes and comments stay in the database, but a game added back is a new one, without
  them). A thumbnail is sent only when its file differs from the one last uploaded (the backend compares their hashes). Holds
  only the current edition: fill it in anew for the next one (the past ones stay in the database).

  Run from backend/: `bun tools/saveGamejam.ts [backendOrigin]` (default http://localhost:3001). Needs CACTU_API_KEY, a key of
  the target backend's `tools` account (`bun tools/apiKeys.ts create tools <label>`; Bun reads it from backend/.env). A game's thumbnail is `tools/thumbnails/<slug>.png`
  (or .jpg, .jpeg, .webp, .avif; at most 2 MB; not in git); a game without one keeps the thumbnail it has
*/

import exitWithError from "./lib/exitWithError"
import type { BunFile } from "bun"
import type { GameLink } from "@fet/games/games"

type Game = {
  /** Unique within the jam: finds the game again on the next run, and its thumbnail */
  slug: string

  /** The author's Discord account: their user is created from it if they have never logged in */
  authorDiscordId: string

  name: string
  description: null | string

  /** Links that last (some file hosts' direct links expire) */
  links: [ GameLink, ...GameLink[] ]
}

const THUMBNAILS_PATH = `tools/thumbnails`

const THUMBNAIL_EXTENSIONS = [ `png`, `jpg`, `jpeg`, `webp`, `avif` ]

/** The jam: dates ISO with an offset (Polish time), `votingOpenUntil` `true` (open, no end), `false` (closed) or an ISO date */
const GAMEJAM = {
  number: 16,
  theme: `Sandbox`,
  extraThemes: [],
  startsAt: `2026-11-20T20:00:00+01:00`,
  endsAt: `2026-11-23T04:00:00+01:00`,
  assets: `Używamy assetów własnych lub na licencji pozwalającej na użycie z obowiązkowym umieszczeniem informacji wewnątrz gry o użytych nieautorskich assetach podając autora, typ licencji, link do zasobu oraz premiowaniem własnych assetów (np. w formie wyższej wagi dla ocen za oprawę audiowizualną). Zezwalamy na używanie AI`,
  gameTraits: [] as string[],
  description: null as null | string,
  votingOpenUntil: `2026-11-29T04:00:00+01:00` as boolean | string,
  // votingOpenUntil: false as boolean | string,
}

/** The jam's games; new ones are added, and shown, in this order */
const GAMES:Game[] = [
  {
    slug: `darude-cactustorm`,
    authorDiscordId: `264095666479955971`,
    name: `Darude - CactuStorm`,
    description: `
      Piaskownica to nie tylko sposób rozgrywki, to w zasadzie podstawa pustyni!

      "Mój panie, do obsługi tego urządzenia potrzeba kilku wyszkolonych inżynierów!"

      To na pewno nie o tej grze! W CactuStorm wcielasz się w rolę obrońcy uciśnionych, ostatnią nadzieję ludzkości. Walcz z hordami wroga w tej grze mechanicznie opartej o baloniki i syzyfowej pracy, wciel się w inżyniera obronnego i stratega! Możesz też po prostu posłuchać muzyczki...

      Przed Wami...

      Darude - CactuStorm!

      Wkrótce na steam i w twojej pralce.
    `,
    links: [ { kind:`play`, uri:`https://d0m3k.itch.io/darude-cactustorm` } ],
  },
  {
    slug: `sandboxes-uprising`,
    authorDiscordId: `264419108332896256`,
    name: `Sandboxes uprising`,
    description: `
      Jest to gra rytmiczna luźno (bardzo luźno) inspirowana serią Patapon. Gra jak sama nazwa wskazuje opowiada o wybuchu powstania piaskownic, które postanowiły uciec z osiedla. Celem gracza jest poprowadzić oddział piaskownic ku wolności, odgrywając im przy tym rozkazy w zadanym rytmie wesołej melodyjki. Dodatkowy ficzer stanowi wyzwanie odpowiedniej kalibracji opóźnienia odsłuchu użytkownika, tak by był on dostosowany zarówno do urządzenia odtwarzającego dźwięk, jak i stylu rozgrywki gracza. Pamiętajcie że co złego to nie ja, a grę naprawdę da się przejść, co sam udowodniłem (piszę to chwilę po wypiciu ibuprofenu, który mam nadzieję pomoże mi zwalczyć ból głowy wywołany graniem w tę wybitną produkcję). Zarówno w grze, jak i tu otwarcie przyznaję, że jest to gra zvibecodowana i proszę to uwzględnić w ocenie (i nie wyzywać mnie tylko ChatGPT Astra).

      Uwaga dotycząca kalibracji!
      Polecam przeczytać sekcję Uwaga w "Dostrojenie rytmu". Grę testowałem na słuchawkach bluetooth z olbrzymim delayem, więc mam nadzieję, że spotkało mnie pełne zło związane z tą grą. Moje doświadczenia są takie, że za 1-2 razem podczas dostrajania system potrafi wywalić jakieś kosmiczne opóźnienie nawet 500ms, po kolejnych próbach jednak schodzi niżej. Należy jednak pamiętać, że sama kalibracja startowa prawdopodobnie zawyża wartość wynikającą ze sposobu gry użytkownika, dlatego warto zostawić zaznaczoną automatyczną kalibrację, która działa zadziwiająco dobrze (np. u mnie wykryty na początku delay wynosił około 230ms, a w praktyce po automatycznej kalibracji grałem na 95ms). Podejrzewam, że najlepiej gra się na głośnikach bo delay jest najmniejszy.
    `,
    links: [ { kind:`play`, uri:`https://sergiuszlts.github.io/sandboxes-uprising` } ],
  },
  {
    slug: `sandbox-of-life`,
    authorDiscordId: `900800001729507398`,
    name: `Sandbox of life`,
    description: `
      Witaj w Piaskownicy!
      Bez względu na swój wiek możesz znaleźć tu wiele ciekawych rzeczy. Musisz jednak uważać, bowiem nie jest to zwyczajna piaskownica...
      Decydując się na zabawę pamiętaj, że poniesiesz tego konsekwencje - zarówno te dobre, jak i złe. Czy jesteś na to gotowy?
      psssst... gdy wystarczająco dużo doświadczysz w swoim życiu i znajdziesz różne przedmioty, czeka Cię nagroda
    `,
    links: [ { kind:`download`, uri:`https://discord.com/channels/315215466215899146/478209069954367498/1574096034265567495` } ],
  },
  {
    slug: `muzyczny-sandbox`,
    authorDiscordId: `191576899582033920`,
    name: `Muzyczny Sandbox`,
    description: `
      Graj melodyjki, stawiając klocki i strzelając w nie kulkami. Albo po prostu naspamuj wszystkiego i ciesz się chaosem. Dodatkowo można wgrać własne dźwięki.
    `,
    links: [
      { kind:`downloadWindows`, uri:`https://www.dropbox.com/scl/fi/js4zrxsld31w2of56pqb3/MusicSandbox.zip?rlkey=cq3jc1i70ro6ciuw9zxbult51&st=ohq1i96q&dl=0` },
      { kind:`downloadLinux`, uri:`https://www.dropbox.com/scl/fi/vuo5ya2o7gfadg4dcvwji/MusicSandbox.zip?rlkey=fi2phe73fslmwcd8m0nue6odz&st=95lp2e2s&dl=0` },
    ],
  },
  {
    slug: `to-moja-piaskownica`,
    authorDiscordId: `263736841025355777`,
    name: `To moja piaskownica!`,
    description: `
      Pewnego dnia pewna mama, pewna swego zbyt pewnego siebie syna, udała się z nim na pewien plac zabaw. To co działo się dalej, przechodzi ludzkie pojęcie
    `,
    links: [ { kind:`play`, uri:`https://evolveye.github.io/Game_jams/CactuJam-16/out/` } ],
  },
  {
    slug: `plaza-w-darlowku`,
    authorDiscordId: `252415845903499264`,
    name: `Plaża w Darłówku`,
    description: `
      Pośrodku plaży w Darłówku stoi sobie zamek z piasku, a w nim król Maciuś Pierwszy, który nie zamierza go oddać. Za dnia przemierza wydmy, ścina uschnięte drzewa, zbiera kamyki oraz kryształy (z plastiku). Następnie z zebranych surowców stawia barykady i wieże wzdłuż ścieżek prowadzących do zamku. Gdy zapada noc, z portali wychodzą koszmary ze snów Maciusia, czyli gobliny, rycerze i olbrzymy. Każda fala jest silniejsza od poprzedniej, a kiedy zamek runie, gra się kończy.

      Ulepszaj narzędzie, sięgaj po coraz lepsze surowce i sprawdź, ile dni przetrwa twoje królestwo. Każda mapa jest generowana losowo.
    `,
    links: [ { kind:`play`, uri:`https://rhanjie.itch.io/cactujam2026` } ],
  },
  {
    slug: `sandbox-water-crisis`,
    authorDiscordId: `406202717313302540`,
    name: `Sandbox - Water Crisis`,
    description: `
      W odległej i zapomnianej piaskownicy, żył sobie mały piaskowy Golem. Właśnie wybudował swój pierwszy zamek z piasku, gdy pojawiło się niespodziewane zagrożenie - woda. Pomóż małemu piaskowemu Golemowi obronić swój dom, przy pomocy worków z piaskiem.
    `,
    links: [ { kind:`download`, uri:`https://drserver.itch.io/sandbox-water-crisis` } ],
  },
  {
    slug: `the-glass-housing-program`,
    authorDiscordId: `822053527055630386`,
    name: `Sand Theft · The Glass Housing Program`,
    description: `
      Nazywam się Cezary Baryka i jestem właścicielem oto tego szklanego domu.. ale tak w sumie, to czemu tylko jednego? Zbuduję przyszłość, zbuduję... Szklany Wszechświat
    `,
    links: [ { kind:`play`, uri:`https://felix-1871.github.io/sand-theft/` } ],
  },
]

const backendOrigin = Bun.argv[ 2 ] ?? `http://localhost:3001`

const apiKey = process.env.CACTU_API_KEY
if (!apiKey) exitWithError( `Missing CACTU_API_KEY`, `Set it to an API key of the target backend's \`tools\` account` )

const authorization = `Bearer ${apiKey}`
const jamUri = `${backendOrigin}/api/v1/gamejams/${GAMEJAM.number}`
let failedCount = 0

const { number, ...gamejam } = GAMEJAM
const gamejamResponse = await sendJson( jamUri, gamejam )

await logResult( `CactuJam #${number}`, gamejamResponse )
if (!gamejamResponse.ok) process.exit( 1 )

const thumbnails = new Map<string, { file: BunFile, hash: string }>()

for (const { slug } of GAMES) {
  const file = await findThumbnail( slug )
  if (!file) continue

  thumbnails.set( slug, { file, hash:new Bun.CryptoHasher( `sha256` ).update( await file.bytes() ).digest( `hex` ) } )
}

const games = GAMES.map( game => ({ ...game, thumbnailHash:thumbnails.get( game.slug )?.hash }) )
const gamesResponse = await sendJson( `${jamUri}/games`, { games } )
if (!gamesResponse.ok) {
  await logResult( `Games`, gamesResponse )
  process.exit( 1 )
}

const { ids, deletedSlugs, outdatedThumbnails } = await gamesResponse.json() as { ids: Record<string, number>, deletedSlugs: string[], outdatedThumbnails: string[] }

console.log( `Games: ${GAMES.map( game => `${game.slug} (#${ids[ game.slug ]})` ).join( `, ` )}` )
if (deletedSlugs.length) console.log( `Deleted, no longer listed: ${deletedSlugs.join( `, ` )}` )

for (const { slug } of GAMES) {
  const thumbnail = thumbnails.get( slug )
  if (!thumbnail) {
    console.log( `${slug} thumbnail: none in ${THUMBNAILS_PATH}, kept as it is` )
    continue
  }

  if (outdatedThumbnails && !outdatedThumbnails.includes( slug )) {
    console.log( `${slug} thumbnail: unchanged, not sent` )
    continue
  }

  const thumbnailResponse = await fetch( `${jamUri}/games/${slug}/thumbnail`, { method:`PUT`, headers:{ Authorization:authorization }, body:thumbnail.file } )
    .catch( error => exitWithError( `Cannot reach ${backendOrigin}`, error.message ) )

  await logResult( `${slug} thumbnail`, thumbnailResponse )
}

if (failedCount) process.exit( 1 )

function sendJson( uri:string, body:unknown ) {
  return fetch( uri, { method:`PUT`, headers:{ "Content-Type":`application/json`, Authorization:authorization }, body:JSON.stringify( body ) } )
    .catch( error => exitWithError( `Cannot reach ${backendOrigin}`, error.message ) )
}

async function findThumbnail( slug:string ) {
  for (const extension of THUMBNAIL_EXTENSIONS) {
    const file = Bun.file( `${THUMBNAILS_PATH}/${slug}.${extension}` )
    if (await file.exists()) return file
  }

  return null
}

async function logResult( label:string, response:Response ) {
  if (response.ok) return console.log( `${label}: ${response.status}` )

  const { code, details } = await response.json().catch( () => ({}) ) as { code?: string, details?: string }

  failedCount++
  console.error( `${label}: ${response.status} ${code ?? ``}${details ? `\n${details}` : ``}` )
}
