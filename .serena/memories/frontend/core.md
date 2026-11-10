# Frontend

Target structure and rules: `mem:frontend/architecture` (and `frontend/ARCHITECTURE.md`). The redesign port (plan, status): `mem:frontend/redesign`.

- Astro 7, `output: server`, `@astrojs/node` standalone adapter, port 3000; Svelte 5 islands.
- Pages: `src/pages/index.astro` only (home; its code in `src/pages/_home/`: `Hero.svelte`, `heroShape.ts`, `CharacterList.svelte`). The jam page is gone until redesign step 7.
- Layout: `src/layouts/AppLayout/` with the frame's own components beside it (`Rail`, `MainNav`, `BrandHead`, `VoidTrail`, `frameClearance.ts`, `_translation/`) (head: theme style + tint script from `@fet/theme`, fonts, favicons; body: `VoidTrail`, `BrandHead`, `.page` with `Rail`).
- Features: auth (session rune, `RailAccount`, `default-avatar.svg`), backends/cactu (API mirror, unused until step 7), brand (cropped `brand.svg` logo + `signet.svg`, `BRAND` sizes), cellShapes (the app's holes in the void: outlines with cactu-letter corners, `createBlockGrid`/`biteEdge`/`interpolateCurve`, `BLOCK_SIZE` 36, `HOLE_CURVE`, `roundDownToBlocks`, `Hole` component (everything inside, the hero's world and character list alike, is cut by one clip-path); a page writes only its own cuts, like `_home/heroShape.ts`), characters (one folder per character `characters/<id>/`, named after the character: `index.ts` with its name, sheet, portrait and whole world, real sprites; `characters.ts` = the one `CHARACTERS` map; shared `props.ts`, `standIn.ts`, `worlds.ts` (`createWorldScene`, `getTint`), `shownCharacter` rune), icons, pixelWorld (`createPixelWorld`; terrains/grounds/sparks are pluggable objects), theme (tokens in `tokens.ts`; the tint is only `--glow`, packed as hex in the head's `#tint` script; `base.css`, cactu font), translation, serverOnly.
- Shown character: `?character=<id>` when chosen; else the home page (`AppLayout drawsCharacter`) draws a random one per load, kept in `sessionStorage` for other pages (a session's first other page draws one); the head tint script picks it before paint and leaves it in `<html data-tint>`. No default character.
- pixelWorld extras: `spell.ts` (press on the world = spell: strong lasting trail, bursts on release; a click = ring shockwave; the trail is faint for 1 s after a click), shared by the world trail and `VoidTrail`; world pauses off screen, `VoidTrail` loops only while it has something to draw.
- `Hole` writes its clip paths into a per-instance `<style>` in `<head>` (ids from `$props.id()`).
- Auth: `Session` + `authRune` watch the session's expiry (timer capped at a day) and log out on expiry.
- lib: `lib/color` (mix, lightness, floors), `lib/core/functions` (mostly old unused helpers, kept on purpose; used: `getCookie`, `seeded`, `shuffle`), `lib/core/types/ObjectKeys.ts` (dotted-path types meant for the translator, with type tests), `lib/prepareConfig`.
- Styling: CSS Modules `*.module.css` imported as `classes` (no `:global` for element selectors); tokens from `theme/tokens.ts`; layers declared by `createThemeStyle()` first in `<head>`.
- Fonts via Astro fonts API: Atkinson Hyperlegible (`--font-atkinson`), JetBrains Mono (`--font-jetbrains`), local cactu (`--font-cactu-family`).
- Backend access: `fetchCactu( urn, { body } )` prefixes `clientConfig.BACKEND_ORIGIN`.
- Config: `prepareConfig`; `config.client.ts` (browser-safe) vs `config.ts` (server-only).
- Shared reactive state as Svelte runes in `*.svelte.ts`. Page caching: `Astro.cache.set({ maxAge, swr })`.
