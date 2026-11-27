import { prepareConfig } from "@lib/prepareConfig"

const [ config ] = prepareConfig({
  CACTU_CLIENT_ID: {
    description: `The Discord app's client ID, for the OAuth login`,
    rawValue: process.env.CACTU_CLIENT_ID,
  },
  CACTU_CLIENT_SECRET: {
    description: `The Discord app's client secret, for the OAuth login`,
    rawValue: process.env.CACTU_CLIENT_SECRET,
  },
  CACTU_BOT_TOKEN: {
    description: `The Cactu Discord bot's token, for the Discord API calls`,
    rawValue: process.env.CACTU_BOT_TOKEN,
  },
  CACTU_ADMIN_IDS: {
    description: `Discord user IDs whose accounts get the admin role (every permission) stored, at startup and on their login; removing an ID doesn't take the role back. Comma separated`,
    rawValue: process.env.CACTU_ADMIN_IDS,
    optional: true,
    parser: envValue => envValue.split( `,` ).map( id => id.trim() ).filter( Boolean ),
  },
  CACTU_BOT_SECRET: {
    description: `A secret (at least 32 characters) the backend sends to the Cactu Discord bot's service (\`Authorization: Bearer <secret>\`) when it passes it events; the bot checks it. The bot itself calls the backend with an API key of the \`bot\` account. Unset, no events reach the bot`,
    rawValue: process.env.CACTU_BOT_SECRET,
    optional: true,
    parser: envValue => {
      if (envValue.length < 32) throw new Error( `CACTU_BOT_SECRET must be at least 32 characters long` )
      return envValue
    },
  },
  CACTU_BOT_ORIGIN: {
    description: `The Cactu Discord bot service's origin as the backend reaches it (e.g. http://bot:3002 in a Docker network), for passing it events like the Minecraft server's (with CACTU_BOT_SECRET); unset, those events are dropped`,
    rawValue: process.env.CACTU_BOT_ORIGIN,
    optional: true,
  },
  CACTU_DISCORD_GUILD_ID: {
    description: `The Discord server's ID: its members' roles give the Cactu roles mapped to them (synced on every login), and it is the bot's namespace that gets the Minecraft server's events, sent to it as \`/api/<server ID>/minecraft/events\`; unset, neither happens`,
    rawValue: process.env.CACTU_DISCORD_GUILD_ID,
    optional: true,
    parser: envValue => {
      if (!/^\d{17,20}$/.test( envValue )) throw new Error( `CACTU_DISCORD_GUILD_ID must be a Discord server ID` )
      return envValue
    },
  },
  CACTU_FRONTEND_ORIGIN: {
    description: `The frontend's public origin (e.g. https://cactu.cc): the Cactu Discord bot's login links lead there, and the backend tells it to drop its cached pages after a save (with CACTU_FRONTEND_SECRET); unset, there are no login links and the pages refresh only when their cache expires`,
    rawValue: process.env.CACTU_FRONTEND_ORIGIN,
    optional: true,
  },
  CACTU_FRONTEND_INTERNAL_ORIGIN: {
    description: `The frontend's origin as the backend reaches it (e.g. http://frontend:3000 in a Docker network), for dropping its cached pages; unset, CACTU_FRONTEND_ORIGIN is used`,
    rawValue: process.env.CACTU_FRONTEND_INTERNAL_ORIGIN,
    optional: true,
  },
  CACTU_FRONTEND_SECRET: {
    description: `A secret (at least 32 characters) the backend sends to the frontend (\`Authorization: Bearer <secret>\`) to drop its cached pages after a save; the frontend must have the same one. Unset, the pages refresh only when their cache expires`,
    rawValue: process.env.CACTU_FRONTEND_SECRET,
    optional: true,
    parser: envValue => {
      if (envValue.length < 32) throw new Error( `CACTU_FRONTEND_SECRET must be at least 32 characters long` )
      return envValue
    },
  },
})

export default config
