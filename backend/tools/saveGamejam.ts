/// <reference types="bun" />

/*
  Saves the current CactuJam and its games through the backend: the jam (PUT /api/v1/gamejams/:number), then its whole list of
  games (PUT /api/v1/gamejams/:number/games), then every game's thumbnail (PUT /api/v1/gamejams/:number/games/:slug/thumbnail).
  Every run sends all of it. The list is the truth: a game is found by its slug and saved over (keeping its id, so its votes
  and comments), a new game is added at the end of the site's list (games added together in the list's order), and a game
  removed from the list is deleted (its votes and comments stay in the database, but a game added back is a new one, without
  them). A thumbnail that has not changed keeps its file and address. Holds only the current edition: fill it in anew for the
  next one (the past ones stay in the database).

  Run from backend/: `bun tools/saveGamejam.ts [backendOrigin]` (default http://localhost:3001). Needs CACTU_API_KEY, a key of
  the target backend's `tools` account (`bun tools/apiKeys.ts create tools <label>`; Bun reads it from backend/.env). A game's thumbnail is `tools/thumbnails/<slug>.png`
  (or .jpg, .jpeg, .webp, .avif; at most 2 MB; not in git); a game without one keeps the thumbnail it has
*/

// A module, not a global script: its top-level names stay its own
export {}

type GameLink = { kind: string, uri: string }

type Game = {
  /** Unique within the jam: finds the game again on the next run, and its thumbnail */
  slug: string

  /** The author's Discord account: their user is created from it if they have never logged in */
  authorDiscordId: string

  name: string
  description: null | string

  /**
   * Links that last (some file hosts' direct links expire). `kind` is one of the backend's `GAME_LINK_KINDS`: `download`,
   * `downloadWindows`, `downloadLinux`, `downloadMac`, `play`
   */
  links: [ GameLink, ...GameLink[] ]
}

const THUMBNAILS_PATH = `tools/thumbnails`

const THUMBNAIL_EXTENSIONS = [ `png`, `jpg`, `jpeg`, `webp`, `avif` ]

/** The jam: dates ISO with an offset (Polish time), `votingOpenUntil` `true` (open, no end), `false` (closed) or an ISO date */
const GAMEJAM = {
  number: 15,
  theme: `Naked men`,
  extraThemes: [ `walentynki`, `grubość` ],
  startsAt: `2026-02-20T20:00:00+01:00`,
  endsAt: `2026-02-23T04:00:00+01:00`,
  assets: `Używamy assetów własnych lub na licencji pozwalającej na użycie z obowiązkowym umieszczeniem informacji wewnątrz gry o użytych nieautorskich assetach podając autora, typ licencji, link do zasobu oraz premiowaniem własnych assetów (np. w formie wyższej wagi dla ocen za oprawę audiowizualną). Zezwalamy na używanie AI`,
  gameTraits: [] as string[],
  description: null as null | string,
  votingOpenUntil: false as boolean | string,
}

/** The jam's games; new ones are added, and shown, in this order */
const GAMES:Game[] = [
  {
    slug: `walentynkowa-randeczka`,
    authorDiscordId: `900800001729507398`,
    name: `Walentynkowa Randeczka`,
    description: `Pomóż zakochanym golasom skompletować outfity na ich odświętną randkę ❤️. Uważaj jednak na spadające z nieba przekąski – wyglądają kusząco, ale łatwo od nich zgrubnąć :c. Być kobietą, być kobietą... pamiętaj o okresie. Dobrze, że tabletki trochę pomagają`,
    links: [ { kind:`download`, uri:`https://discord.com/channels/315215466215899146/478209069954367498/1475156786775593022` } ],
  },
  {
    slug: `gdzie-sa-moje-gacie`,
    authorDiscordId: `767377843147374603`,
    name: `Gdzie są moje gacie?`,
    description: `W walentynki lądujesz w tajemniczym labiryncie a do tego kompletnie bez ubrań! Dowiadujesz się że na końcu czeka na Ciebie ukochana ale musisz najpierw odnaleźć swoje rzeczy a przede wszystkim drogę do niej. Czy uda Ci się odnaleźć wszystko i dotrzeć na swoją randkę?`,
    links: [ { kind:`download`, uri:`https://drive.google.com/drive/folders/15sgRHE1ddHzFPkYDoBALX9iVmDihue_u?usp=drive_link` } ],
  },
  {
    slug: `naga-milosc-stasia`,
    authorDiscordId: `325593365053702144`,
    name: `Naga miłość Stasia`,
    description: `Kontrowersyjna opowieść o.... W świecie pełnym bólu, słodyczy i oceny. Nagi staś wypędzony z raju, spotyka na swojej drodze innych "świadomych". Parodia sytuacyjna hehe 😉 wink wink`,
    links: [ { kind:`play`, uri:`https://bstachera.github.io/cj15/` } ],
  },
  {
    slug: `glodni-i-nadzy`,
    authorDiscordId: `287999995230027787`,
    name: `Głodni i nadzy`,
    description: null,
    links: [ { kind:`download`, uri:`https://discord.com/channels/315215466215899146/478209069954367498/1475299270499500183` } ],
  },
  {
    slug: `wyspa-golasow`,
    authorDiscordId: `263736841025355777`,
    name: `Wyspa golasów`,
    description: null,
    links: [ { kind:`play`, uri:`https://evolveye.github.io/Game_jams/CactuJam-15/out/` } ],
  },
  {
    slug: `naked-cupid-game`,
    authorDiscordId: `406202717313302540`,
    name: `Naked Cupid Game`,
    description: `Jesteśmy Kupidynkiem wysłanym przez Króla Miłości, zwanego przez swoje sługi: Otyłym Panem (obecna wersja nie zawiera Otyłego Pana). Gdy nadeszły walentynki, wyruszasz zbierać miłosne żniwa. Przeszywaj nieszczęśników, rozpalając w nich ogień miłości, a znajdując im od razu kogoś do pary, uciesz same niebiosa. Energia wytwarzana z miłosnych podbojów karmi Otyłego Pana. Czy uda Ci się utuczyć go odpowiednio mocno, w ograniczonym czasie walentynkowym? (obecna wersja nie ogranicza Cię czasowo, gdyż Otyły Pan, nie pilnuje swoich sług)`,
    links: [ { kind:`download`, uri:`https://drserver.itch.io/naked-cupid-game` } ],
  },
  {
    slug: `aaaaaa`,
    authorDiscordId: `822053527055630386`,
    name: `AAAAAA`,
    description: `(Analogicznie anonsuję anomalię Aleksandryjskiej awantury). Zbliżają się walentynki, chcesz kupić swojej drugiej połówce prezent, ale okazja! Jeśli obstawisz na to że na następnym meczu NFL pojawi się streaker to jesteś w stanie wygrać 30 krotność tego co włożysz! Jest jeden problem, zainwestowałeś w to pieniądze swojej połówki :( Czas zostać streakerem samemu i ocalić swój honor! Co kryje stadion?`,
    links: [
      { kind:`download`, uri:`https://drive.google.com/file/d/1lkRyVHXSDj-pSVmMuax5MEktt41zmqdM/view?usp=sharing` },
      { kind:`download`, uri:`https://drive.google.com/file/d/1rzqudumZF2snqFWYkPPIJh6RvZ6TjbBz/view?usp=sharing` },
    ],
  },
]

const backendOrigin = Bun.argv[ 2 ] ?? `http://localhost:3001`

const apiKey = process.env.CACTU_API_KEY
if (!apiKey) throw new Error( `Set CACTU_API_KEY to an API key of the target backend's \`tools\` account` )

const authorization = `Bearer ${apiKey}`
const jamUri = `${backendOrigin}/api/v1/gamejams/${GAMEJAM.number}`
let failedCount = 0

const { number, ...gamejam } = GAMEJAM
const gamejamResponse = await sendJson( jamUri, gamejam )

await logResult( `CactuJam #${number}`, gamejamResponse )
if (!gamejamResponse.ok) process.exit( 1 )

const gamesResponse = await sendJson( `${jamUri}/games`, { games:GAMES } )
if (!gamesResponse.ok) {
  await logResult( `Games`, gamesResponse )
  process.exit( 1 )
}

const { ids, deletedSlugs } = await gamesResponse.json() as { ids: Record<string, number>, deletedSlugs: string[] }

console.log( `Games: ${GAMES.map( game => `${game.slug} (#${ids[ game.slug ]})` ).join( `, ` )}` )
if (deletedSlugs.length) console.log( `Deleted, no longer listed: ${deletedSlugs.join( `, ` )}` )

for (const { slug } of GAMES) {
  const thumbnail = await findThumbnail( slug )
  if (!thumbnail) {
    console.log( `${slug} thumbnail: none in ${THUMBNAILS_PATH}, kept as it is` )
    continue
  }

  const thumbnailResponse = await fetch( `${jamUri}/games/${slug}/thumbnail`, { method:`PUT`, headers:{ Authorization:authorization }, body:thumbnail } )

  await logResult( `${slug} thumbnail`, thumbnailResponse )
}

if (failedCount) process.exit( 1 )

function sendJson( uri:string, body:unknown ) {
  return fetch( uri, { method:`PUT`, headers:{ "Content-Type":`application/json`, Authorization:authorization }, body:JSON.stringify( body ) } )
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

  failedCount++
  console.error( `${label}: ${response.status} ${await response.text()}` )
}
