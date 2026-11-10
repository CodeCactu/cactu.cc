# Cactu frontend

The Cactu community site: Astro (server output) with Svelte 5 islands, TypeScript strict, run with Bun. UI text is Polish.

- How the code is split and the rules for new code: [`ARCHITECTURE.md`](ARCHITECTURE.md)
- The redesign in progress (porting `project/demo/v3`), step by step: [`REDESIGN.md`](REDESIGN.md)

## Commands

Run from this folder (lint runs from the repository root).

| Command | Does |
| --- | --- |
| `bun install` | Installs the dependencies |
| `bun run dev` | Starts the dev server (port 3000) |
| `bun run build` | Builds the server into `dist/` (run with `bun dist/server/entry.mjs`) |
| `bun run check` | Generates the translation types, then `astro check` and `svelte-check` |
| `bun test --check` | Type-checks the tests, then runs them (type tests need `--check`) |
| `bun run translations:collect` / `translations:update` | Exchanges the texts with POEditor (`translations/`) |
| `bun run lint` (from the root) | Oxlint with the project's code style (`lint:fix` to fix) |

Configuration comes from `.env` (`BACKEND_ORIGIN`, optionally `DISCORD_CLIENT_ID`); see `src/config.client.ts`.
