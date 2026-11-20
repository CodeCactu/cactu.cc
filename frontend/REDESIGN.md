# Redesign: porting the v3 prototype

The site's new look is designed in a static prototype, `project/demo/v3/` (open `index.html` and `jam.html` from disk;
`project/demo/README.md` describes it). This file is the plan for building it for real in `frontend/`, following
`ARCHITECTURE.md`. Work through the steps in order, one or two per session; tick them off and note decisions here.

The prototype is the visual and behavioural reference, not code to copy: its scripts are classic browser scripts sharing
globals. Port each part into typed modules with small interfaces, keeping the behaviour and the look.

## What the prototype is

- **The frame** (both pages): the "void" (near-black page background, tinted per character), a sticky **rail** on the left
  (the logo's signet, the main navigation, the account at the bottom), the full logo in the top left corner, which folds into
  the signet on scroll, and a smooth **pointer trail** on the void. On narrow screens the rail becomes a bottom tab bar.
- **Zones**: pixel art appears only inside zones, holes in the void cut in blocks of `12 × 3` px cells with corners rounded
  like the cactu font's letters (`curves.js`: `traceCells`, `createRoundedPath`), with a soft inner shadow. Everything outside
  zones is smooth.
- **Pixel worlds** (`world.js`): a canvas scene per character: sky with dithered gradient, stars, sky art (auroras, glowing
  bodies), drifting lines and clouds, far and near hills, ground, props, walking or floating character sprites, parallax with
  the pointer, a pixel pointer trail with per-character sparks. Its darkest layers have a lightness floor (`shell.js`,
  `LIGHTNESS_FLOOR`) so zone edges read against the void.
- **Characters** (`cast.js`): the cast (`CHARACTERS`), each with a night scene (`NIGHT`: sky base, glow, terrain, colours,
  props, characters), scenery (`SCENERY`) and sky art (`shell.js`, `SKY_ART`). The **shown character** (`?character=` when chosen;
  otherwise random on every home page load and kept in `sessionStorage` for the other pages; no default) tints the whole page (`--void`, `--glow`, `--edge`, `--earth`) and picks the worlds.
- **Home** (`index.html`, `main.js`): the hero, a large zone shaped around the logo, the rail and the cast panel; the cast
  list (roster) on the right selects the shown character; a chip links to the running CactuJam.
- **CactuJam** (`jam.html`, `jam.js`, `jam.css`): a low band zone with the title in a pocket of void at its bottom left
  ("Więcej miejsca" header); the edition's terms ("Zasady edycji": theme, extra themes, duration, assets rule); three
  columns: instructions with the vote's progress, the source list of games, the category tier tables (drag and drop, only
  logged in); clicking a game opens its card anchored over the instructions (CSS anchor positioning) with a description,
  rating buttons per category (voting without dragging, keyboard friendly) and a comment field.
  Kept for later, not shown: the "Panel" header (`?header=panel`), the title on a pixel panel floating in the band's sky,
  with real selectable text over it (`panelImage`, `panelLayout`).

## Target slices

| Slice | Holds | From the prototype |
| --- | --- | --- |
| `cellShapes/` (a feature) | The app's holes in the void: tracing filled cells into outlines with rounded corners (`outline.ts`), the block grid, edges bitten by the void, `BLOCK_SIZE`/`HOLE_CURVE` and block-rounded heights (`blocks.ts`), a smooth curve for edges (`curve.ts`), the `Hole` component (its content, and anything lying over it, cut to the hole, with the void's shadow) | `curves.js` (`traceCells`, `createRoundedPath`, `withoutSlivers`, ...), `utils.js` (`seeded`) |
| `lib/dragDrop/` | Headless pointer drag engine: press threshold, pointer capture, ghost, placeholder slot, FLIP reordering, edge autoscroll, click suppression after a drag, Escape to cancel; rules as callbacks (`canDrop`) | `jam.js` (`listenToDrags` ... `flip`) |
| `lib/color/` | Colour helpers: `mix`, lightness (CIE L*), lightness floor | `utils.js` (`mix`), `shell.js` (`liftToFloor`, `measureLightness`), `world.js` (`convertHexToRgb`) |
| `theme/` | Tokens (`tokens.ts`, written into `<head>`), fonts (cactu local; Atkinson Hyperlegible, JetBrains Mono, Tiny5 via Astro fonts), the character tint (`tintFor( character )`, `@property` registrations) and the inline no-flash tint script | `style.css` `:root`, `shell.js` (`ambientOf`, `tintPage`) |
| `controls/` | `Button`, `Link`, `NavItem`, `Chip` (the now chip, the voting deadline), `SegmentedChoice` (rating buttons), `IconButton` | `style.css`, `jam.css` |
| `flow/` | `Row`, `Columns`, `Stack`, `Popover` (incl. anchored), `Sheet` (narrow screens' bottom sheet), `Loader`, `DefinitionRow` (the edition's terms) | `jam.css` (`.gameCard`, `.jamBrief`) |
| `icons/` | Icon components (move `src/icons/` here) | `shell.js` (`ICONS`) |
| `brand/` | The logo pieces (wordmark, signet, full logo), folding on scroll, the cactus avatar drawing | `brand.svg`, `brand-word.svg`, `signet.svg`, `shell.js` (`foldBrandOnScroll`), `world.js` (`drawCactusAvatar`) |
| `characters/` | The characters: ids, names, sprite sheets (imported as assets), scenes, sky art, trail sparks; the shown character as a rune (`shownCharacter.svelte.ts`: URL param, else random on the home page and kept for the session, links keep it) | `cast.js`, `shell.js` (`SKY_ART`, `TRAIL_SPARKS`, `shownCharacter`, `keepCharacterInLinks`), `project/characters/` |
| `pixelWorld/` | The canvas engine (`createPixelWorld( canvas, scene ) → { destroy }`, paused while off screen), its layers as internal modules, sprite loading, the pixel trail and sparks, the pointer's spells (`spell.ts`: a press draws a strong stroke that bursts on release, a click is a shockwave, the trail is faint for a second after it), plates; the page's component mounts it on its own canvas | `world.js`, `shell.js` (`worldOptions`, `createSkyArt`, `trailRamp`) |
| `zones/` | `Zone.svelte`: a field whose shape comes from a function prop (cells → path), clipped content, the inner shadow, rebuilt on resize | `curves.js` (`prepareShapeSvg`), `main.js` (`watchField`, `buildField`), `jam.js` (`watchBand`, `buildBand`) |
| `layouts/AppLayout/` (beside the layout, not a feature) | The app frame: `Rail`, `MainNav`, `AccountSlot`, `BrandHead`, the tab bar of narrow screens, `VoidTrail` (smooth pointer trail) | `shell.js` (`startShell`, `startTrail`), `style.css` |
| `auth/` | Session, the auth rune, the rail's account (avatar, name, level, login through Discord) | existing `features/auth/` + `style.css` (`.railAccount`) |
| `cactuJam/` | Only what both pages need about the running edition: its data (`edition.ts`: number, themes, dates, the voting deadline) and its phase ("głosowanie jeszcze 2 dni"), shown by the home page's chip and the jam page | `index.html` (`.nowChip`), `jam.html` (`.jamPhase`, `.jamBrief`) |
| `translation/` | Polish dictionaries for all of the above, plural helper | `jam.js` (`plural`), every UI text |

Layout: `layouts/AppLayout/` replaces `RootLayout` + `SquaresOverlayLayout`.

### Page code

Code used by one page only stays with that page (`ARCHITECTURE.md`, "Where code goes"):

| Page | Its own code | From the prototype |
| --- | --- | --- |
| `pages/index.astro`, code in `pages/_page/` | The hero shape around the logo, the rail and the cast panel; the cast panel with the roster; selecting a character | `main.js` (`createHeroShape`, `clearances`, `buildCastPanel`, `fillRoster`, `selectCharacter`) |
| `pages/cactu-jam/index.astro`, code in `pages/cactu-jam/_page/` | The band header (band shape, title pocket, the optional panel), the edition's terms, the voting board (source list, tier tables, game card, progress, saved state, comments) on `backends/cactu` and `auth`, the board's drag rules on `lib/dragDrop` | `jam.js`, `jam.css`, `jam.html` |

If a piece of a page is later needed elsewhere (say the game card on a results page), it moves to a feature then.

## Steps

Each step ends with `bun run lint` and `bun run check` clean, `bun test` and `bun run build` passing, and the result compared with the prototype at 1920,
1417, 1100 and 390 px wide.

1. [x] **Groundwork.** Scripts through Bun (`bunx --bun astro ...`); remove `package-lock.json`; decide on unused dependencies
   (`nanostores`, `vanjs-core`); cascade layers; `translation/` with the Polish dictionary and a `t()` helper. Library
   versions are updated in a separate pass, not here.
   Done: scripts run on Bun (Astro 7 needs Node 22.22+, Bun avoids that), `package-lock.json` removed, `nanostores` and
   `vanjs-core` removed (unused), dead React/Next leftovers removed; the layers `reset, theme, lib, features, layout` declared
   in `RootLayout.css` (move to `AppLayout` in step 5); `features/translation/` with the utilities (`createTranslator`,
   languages), texts owned by slices in `_translation/<name>.<language>.yml` (POEditor's YAML shape, plurals as nested forms),
   types and POEditor exchange by `translations/translations.ts`; plurals by `Intl.PluralRules`; markdown for long texts comes with the first long text. Tooling: Oxlint replaced ESLint; `bun run check`.
2. [x] **Theme.** Tokens from the prototype's `style.css` and `jam.css` (`--void`, `--glow`, `--edge`, `--earth`, ink colours,
   `--card`, radii, `--column-gap:28px`, fonts); the character tint with `@property`; the inline script in the layout's
   `<head>` that applies the shown character's tint before the first paint (SSR does not know it: the script reads `?character=`, the session's character or draws a random one, keeps it for the session and leaves it in `<html data-tint>`).
3. [ ] **lib.** `cellShapes`, `color`, `dragDrop`, each with `bun test` tests for its pure parts.
   Done for the home page: `features/cellShapes` (tracing, rounded paths, `createCellsPath`; Cactu's own, so a feature; the
   sliver removal is left out until a shape needs it), `lib/color`, `seeded` and `shuffle` in `lib/core/functions/random.ts`. `dragDrop` comes with step 7.
4. [x] **Characters and worlds.** `characters/` (data typed, sprites imported), `pixelWorld/` (engine split into layer modules, one
   public `createPixelWorld`; no `PixelWorld.svelte`: the hero mounts it on its own canvas). Revised with the jam page (a second
   world): `WorldCanvas.svelte` (a scene prop; fades between worlds, drops stale builds) and `keepWithin` live in `pixelWorld/`,
   `observeSize` (rebuild on resize) in `lib/dom/`; each page keeps only its shape and its scene's layout.
5. [x] **Frame.** `zones/`, `brand/`, the frame beside `AppLayout`, `auth` account, `AppLayout`; navigation keeps `?character=`; the void trail.
   Decide whether to keep `ClientRouter` view transitions (the rail and trail canvas could persist across pages).
6. [x] **Home.** `pages/_page/`: the hero, the roster; the now chip from `features/cactuJam`; replaces `CactuBanner` and the old
   layout on `/`.
   Done (steps 2, 4–6): `theme/` (tokens, base, `applyTint`; fonts through Astro's font API in `astro.config.mjs`), `icons/`,
   `brand/`, `characters/` (a folder per character, named after it, with everything about it, joined in one `CHARACTERS`
   map; no descriptions; shared props, stand-in drawing, `createWorldScene`, `getTint`, the `shownCharacter` rune),
   `pixelWorld/` (`createPixelWorld` with its layers as modules; terrains, grounds and sparks are objects in their own
   files, picked by the scenes), the frame beside `layouts/AppLayout/` (`Rail`, `MainNav`, `BrandHead`, `VoidTrail`,
   `measureFrameClearance`), `auth`'s `RailAccount`, `layouts/AppLayout/`, and the home page (`pages/_page/`: `Hero`,
   `heroShape.ts`, `CharacterList`). Decisions: `ClientRouter` dropped; the cascade layers are declared in an inline `<style>`
   first in `<head>` (the bundle may put a component's layer first otherwise); the hero is `client:only` (the characters are
   shuffled per visit); `zones/` was not made, the hero's shape lives with the page until a second zone appears. Not yet:
   the now chip and CactuJam as a live page (they come with step 7 and the edition's data), the account's level and XP (no
   data in the backend), the footer.
7. [x] **CactuJam.** The page's own code beside `pages/cactu-jam/index.astro`: header, terms, board on the real API (games, categories, votes, comments, session); the drag
   rules from the prototype (copy from the list, move within a category only, drop on the list to remove); the anchored
   card; narrow screens (list as a bottom strip, card as a sheet). Replaces `tierLadder/` and `GamesTable.svelte`.
   Done: `features/cactuJam/` (`edition.ts` with the prototype's stand-in values, `getJamPhase`), the navigation's live light
   and path, the home page's now chip, `lib/dragDrop/` (`createDragDrop`: press threshold, ghost, pointer capture, edge
   autoscroll, Escape, click suppression, landing; `findSlotIndex`; the rules stay with the page as callbacks; the reordering
   is Svelte's `animate:flip`), `features/backends/cactu/index.ts`, and the page in `pages/cactu-jam/_page/` (every page's code is in its `_page/`
   folder: Astro 7 warns about `.svelte` files directly in `pages/`): the band (cut around the logo and the title's pocket;
   since 2026-11-18 `features/band/` `BandHeader` + `bandShape.ts`, shared with the heads page), `JamTitle`, `EditionTerms`, `VotingBoard` (votes, saving, drag rules), `Guide`,
   `SourceList`, `CategoryTable`, `GameCard` (manual popover anchored to the guide), `GameThumb`, `votes.ts` (pure rules,
   tested). Votes are saved on every change (in order), comments 0.8 s after typing stops. After the voting deadline the
   board is read-only. Not done: the "Panel" header (dropped for now), stand-in thumbnails (a game without one shows its
   first letter), the footer.
   Review (2026-11-10), fixed the same day: the board checks the deadline in the browser too (a cached page closes at it,
   also while open); without the backend the page shows a note in place of the voting (503, not cached); comments still
   waiting are sent on `pagehide` (`keepalive`); on phones a game drags in any direction (tiles keep `touch-action: none`;
   the page scrolls by swiping beside them), autoscroll stops at the games strip's top (`getScrollArea`), starts only
   once the pointer has left an edge's zone (a game lifted out of the strip doesn't scroll the page) and only after it has
   stayed in the zone for 350 ms (passing through it on the way to the strip never scrolls: removing comes first); login comes back
   to the page it started from (`auth.rememberReturn`); Escape in the comment only leaves it; the slot is measured without
   the slide's transform (`measureLayoutBox`); the vote's loading state follows the convention; no "rated in" tooltips for
   guests; a press outside the thumbnail centres the ghost under the pointer; the instruction fades under the card (not
   `visibility: hidden`: a hidden anchor hides the anchored card too); the card's name runs the card's full width.
   Still open:
   - The backend rejects votes and comments (403 `{ code:VOTING_ENDED }`) unless the running edition's `votingOpenUntil` is open
     (see "The edition" below).
   - Tests cover only the pure parts; the logged-in flows need the MSW + Playwright suite (mocks behind a build-time flag,
     loaded by dynamic `import()`, so the production build never contains them).
   - Repeated code to consider: the logo stepping in `heroShape.ts`/`bandShape.ts`, the label and cactu-heading text styles
     (8× and 12×), the cell corner radius (7×) and the lifted night background (3×) as tokens.

8. **Cleanup.** Remove the legacy code below; update `ARCHITECTURE.md` and the Serena memories.

## The CactuJam API

Every jam is under `/api/v1/gamejams/:number`; reads also take `@current` for the running jam (the highest number). Writes name
a jam by its number and are for admins (`withAdmin`: `Authorization: Bearer <CACTU_ADMIN_SECRET>` from another backend or a
script, or a logged-in user listed in `CACTU_ADMIN_IDS`).

| Endpoint | Who | What |
|---|---|---|
| `GET /api/v1/gamejams` | admin | `{ gamejams }`: every jam |
| `GET /api/v1/gamejams/:number` | anyone | `{ gamejam }`; `@current` gives null before the first jam |
| `PUT /api/v1/gamejams/:number` | admin | saves the jam (`backend/tools/saveGamejam.ts`) |
| `GET /api/v1/gamejams/:number/categories` | anyone | `{ categories }` |
| `GET /api/v1/gamejams/:number/games` | anyone | `{ games }`, in the order they were added (`createdAt`, then id) |
| `PUT /api/v1/gamejams/:number/games` | admin | the jam's whole list (`backend/tools/saveGamejam.ts`): games found by slug and saved over, new ones added in its order; games missing from it are deleted |
| `GET`, `PUT /api/v1/gamejams/:number/games/:slug/thumbnail` | anyone, admin | the thumbnail; PUT takes the image as the body |
| `GET`, `PUT /api/v1/gamejams/:number/votes/@my` | logged in | the user's votes in the jam |
| `GET`, `PUT /api/v1/gamejams/:number/comments/@my` | logged in | the user's comments in the jam |

A jam: `number`, `theme`, `extraThemes` (may be empty), `startsAt`, `endsAt`, `assets`, `gameTraits` (may be empty),
`description` (null or text), `votingOpenUntil` (`true` open with no end, `false` closed, or an ISO date: open until then;
stored as `votingOpenUntilJson`). Dates are ISO with an offset, e.g. `2026-11-15T23:59:00+01:00`. Votes and comments are
stored per jam and taken only while that jam's `votingOpenUntil` is open.

A game: `id` (given by the database, never reused even after a deletion: the votes' key), `slug` (its key within its jam,
lowercase words joined by hyphens; another jam may reuse it), `name`, `description` (null or
text), `links` (at least one `{ kind, uri }`: `kind` from the backend's `GAME_LINK_KINDS`, `download`, `downloadWindows`,
`downloadLinux`, `downloadMac`, `play`; a button each on the card, its text from the translation's `gameLinks`, "Pobierz" for
a kind without one, numbered when a kind repeats), `author` (`id`, `name`, `avatarUri`) and
`thumbnailUri` (its address changes with every upload, so it is cached for good). A game is saved with its author's Discord
id: the author's user is created from that account if they have never logged in. Thumbnails: PNG, JPEG, WebP or AVIF, at
most 2 MB, recognised by their bytes, stored compressed in `backend/uploads/games/thumbnails/` (a PNG as the smaller of a
lossless WebP and an AVIF, so pixel art keeps its pixels; anything else as AVIF).

Users have their own ids; the services they log in with are their integrations (`integrationsJson`, only Discord for now),
which also give their name and avatar, synced on every login. The avatar is the backend's own compressed copy, downloaded
again only when Discord's changes: `GET /api/v1/users/:id/avatar` (`avatarUri`, null without an avatar: the default one is shown).

The jam page loads `@current` on the server, then its games and categories by number (backend down: 503, plain title, a
note; none announced: a neutral note); the navigation's live light and the home page's chip load `@current` in the browser
(`jamEdition` in `features/cactuJam`) and show nothing without it.

## Data the backend does not serve yet

- Category labels, descriptions and the text of every rating, per category id (`theme`, `readability`, `impressions`,
  `realisation`, `rules`, `bonus`); the backend serves only `name` and `highestValue`. They are used by the jam page only,
  so they stay with it (its texts in the translation dictionary); today they are in `pages/cactu-jam/_utils/GamesTable.svelte`.

Votes are `Record<categoryId, Record<ratingValue, gameId[]>>`, as the backend stores them (`PUT /api/v1/gamejams/:number/votes/@my`).

## Open decisions

- Keep or drop `ClientRouter` (view transitions).
- English as a second language now or later (the structure supports both).
- The "Panel" header: keep its code with the jam page behind an option, or drop it.

## Legacy (replace, do not extend)

Removed with the home page: the old layouts, `CactuBanner`, `dynamicBackgrounds`, `tierLadder`, the old jam page with
`GamesTable.svelte`, `lib/core/flow`, `controls/` and `flow/` (to be rebuilt in Svelte when needed), the Lato font and
`src/icons/`. Still from before: `features/backends/` (kept for the jam page, step 7) and `lib/core/functions`.
