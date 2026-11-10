# Frontend architecture (target)

Authoritative: `frontend/ARCHITECTURE.md` (read before writing frontend code). Invariants:
- Astro + Svelte 5, run with Bun (`bunx --bun astro ...`, `bun test`, prod `bun dist/server/entry.mjs`).
- Placement by who uses it: one page only -> beside that page's `index.astro` (in a `_page/` folder: home `pages/_page/`, CactuJam `pages/cactu-jam/_page/`); several pages/layouts -> `features/`; any app -> `lib/`. Move down a level only when a second user appears; nothing imports a page's files.
- In `pages/`, every `.astro/.md/.ts/.js` file is a route: page code that is not a route gets a `_` prefix (`_rules.ts`, `_state.svelte.ts`) or a `_` folder; `.svelte`/`.css` need none.
- Every component is `.svelte` (esp. `controls/`, `flow/`); `.astro` only for pages (`index.astro`) and layouts.
  Components take everything via props (callbacks, snippets) so plain TS can `mount()` them (game logic, canvas engines).
- Vertical slices `src/features/<slice>/` with `index.ts` as the only import surface for other slices; logic in `.ts` beside components; runes in `*.svelte.ts`.
- Dependency direction pages -> layouts -> features -> lib. `src/lib/` = headless, general-purpose, no styling, no `@fet/`/`@/` imports (shareable like an npm package); code made for Cactu's own look (e.g. `cellShapes`) is a feature even without styling. `lib/core` is only the basic helpers (colours are `lib/color`).
- Base slices: `theme` (tokens in `tokens.ts` = single source of truth, written into `<head>` with the cascade layers by `createThemeStyle()`; fonts; character tint and its head script `createTintScript()`), `controls`, `flow`, `translation` (pl default; no hard-coded UI text), `backends/<api>` (loadX/queryX/saveX), `serverOnly`.
- `config.ts` server-only (imports `@fet/serverOnly`), `config.client.ts` browser-safe (inlined via `config.astro`); env read only through `prepareConfig`.
- Pluggable variants are objects in their own files, not string unions with if-chains (e.g. pixelWorld terrains, grounds, sparks).
- Data matrices (pixel maps, dither tables, rect lists) are written one row per line, columns aligned.
- Strategic programming (Ousterhout): deep modules, information hiding, define errors out of existence, design big pieces twice.
