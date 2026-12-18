# cactu.cc

The website of my small online community, Cactu: game jams with voting, Discord login and Minecraft server integrations. It runs at [cactu.cc](https://cactu.cc).

The interface is in Polish, because the community is Polish. The code and documentation are in English.

## What it does

- **Game jams:** a page for the current CactuJam with its theme, dates and games. Members vote by dragging games into categories, and can leave comments.
- **Results:** jam managers see all votes and the calculated results.
- **Login:** through Discord, or with a one-time code from the community's Discord bot.
- **Roles and permissions:** Discord roles can give roles on the website, and each role grants a set of permissions.
- **Minecraft satellite maps:** a viewer for terrain maps of the server's world, for logged-in users.
- **Minecraft heads:** a searchable catalog of decorative heads.
- **Minecraft events:** the backend receives game events, such as deaths and advancements, and passes them to the Discord bot.

The plugins on the Minecraft side are in [minecraft-plugins](https://github.com/Evolveye/minecraft-plugins). The Discord bot is a separate service and is not part of this repository.

## How it is built

| Folder | What is inside |
| --- | --- |
| `frontend` | Astro with server rendering and Svelte 5 components |
| `backend` | HTTP API on Bun, with SQLite as the database and Zod for checking input |
| `project` | Design work: character sprites and prototypes of the redesign |

Both parts use strict TypeScript.

**One direction of dependencies.** Frontend code can import only to the right:

```
pages  →  layouts  →  features  →  lib
```

Each feature is one folder with its components, styles, logic and texts, and other code uses it only through its `index.ts`. The details are in [`frontend/ARCHITECTURE.md`](frontend/ARCHITECTURE.md).

**Typed permissions without a central list.** Each backend feature registers its own permissions, and TypeScript joins them into one type. A typo in a permission name is a compile error.

```ts
const permissions = registerPermissions({
  "gamejams.vote": [],
  "gamejams.manage": [ `gamejams.vote` ], // managing includes voting
})
```

Roles can also use patterns, such as `satellite.*`. People and services (the bot, the Minecraft server) go through the same checks: people with a session, services with an API key.

## Run it locally

You need [Bun](https://bun.sh). Install the folders one after another, because parallel installs can fail on Bun's shared cache:

```sh
git clone https://github.com/CodeCactu/cactu.cc.git
cd cactu.cc
bun install
cd backend && bun install
cd ../frontend && bun install
```

Create `backend/.env` and `frontend/.env` with the variables listed below. Then start the backend (port 3001):

```sh
cd backend
mkdir data
bun run dev
```

and, in a second terminal, the frontend (port 3000):

```sh
cd frontend
bun run dev
```

The pages work with placeholder Discord values. Login needs a real Discord application.

### Checks

| Folder | Command | What it does |
| --- | --- | --- |
| root | `bun run lint` | Lints both parts with Oxlint |
| `backend` | `bun run check` | Type check |
| `backend` | `bun test` | Tests |
| `frontend` | `bun run check` | Type check of Astro, Svelte and TypeScript |
| `frontend` | `bun test --check` | Type check of the tests, then the tests |
| `frontend` | `bun run build` | Production build |

### Environment variables

| Where | Required | Optional |
| --- | --- | --- |
| `backend` | `CACTU_CLIENT_ID`, `CACTU_CLIENT_SECRET`, `CACTU_BOT_TOKEN` | `CACTU_ADMIN_IDS`, `CACTU_BOT_ORIGIN`, `CACTU_BOT_SECRET`, `CACTU_DISCORD_GUILD_ID`, `CACTU_FRONTEND_ORIGIN`, `CACTU_FRONTEND_INTERNAL_ORIGIN`, `CACTU_FRONTEND_SECRET` |
| `backend/tools` | | `CACTU_API_KEY` |
| `frontend` | `BACKEND_ORIGIN` | `DISCORD_CLIENT_ID`, `CACTU_FRONTEND_SECRET` |

Each variable is described in [`backend/src/config.ts`](backend/src/config.ts), [`frontend/src/config.ts`](frontend/src/config.ts) and [`frontend/src/config.client.ts`](frontend/src/config.client.ts).

## License

ISC
