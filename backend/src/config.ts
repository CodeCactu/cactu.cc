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
    description: `The Discord bot's token, for the Discord API calls`,
    rawValue: process.env.CACTU_BOT_TOKEN,
  },
  CACTU_ADMIN_IDS: {
    description: `Discord user IDs of the admins, comma separated: they may save CactuJam editions`,
    rawValue: process.env.CACTU_ADMIN_IDS,
    optional: true,
    parser: envValue => envValue.split( `,` ).map( id => id.trim() ).filter( Boolean ),
  },
  CACTU_ADMIN_SECRET: {
    description: `A secret (at least 32 characters) that lets other backends and scripts act as an admin, sent as \`Authorization: Bearer <secret>\`; unset, only logged-in admins may`,
    rawValue: process.env.CACTU_ADMIN_SECRET,
    optional: true,
    parser: envValue => {
      if (envValue.length < 32) throw new Error( `CACTU_ADMIN_SECRET must be at least 32 characters long` )
      return envValue
    },
  },
  CACTU_BOT_SECRET: {
    description: `A secret (at least 32 characters) of the Discord bot's service, sent as \`Authorization: Bearer <secret>\` to create login codes, and checked by the bot when the backend passes it events; unset, logging in with the bot is off and no events reach it`,
    rawValue: process.env.CACTU_BOT_SECRET,
    optional: true,
    parser: envValue => {
      if (envValue.length < 32) throw new Error( `CACTU_BOT_SECRET must be at least 32 characters long` )
      return envValue
    },
  },
  CACTU_BOT_ORIGIN: {
    description: `The Discord bot service's origin as the backend reaches it (e.g. http://bot:3002 in a Docker network), for passing it events like the Minecraft server's (with CACTU_BOT_SECRET); unset, those events are dropped`,
    rawValue: process.env.CACTU_BOT_ORIGIN,
    optional: true,
  },
  CACTU_MINECRAFT_SECRET: {
    description: `A secret (at least 32 characters) of the Minecraft server's plugins (their CC_API_LINK__EXTERNAL_API_SECRET), sent as \`Authorization: Bearer <secret>\` with game events; unset, the events are refused`,
    rawValue: process.env.CACTU_MINECRAFT_SECRET,
    optional: true,
    parser: envValue => {
      if (envValue.length < 32) throw new Error( `CACTU_MINECRAFT_SECRET must be at least 32 characters long` )
      return envValue
    },
  },
  CACTU_DISCORD_ID: {
    description: `The Discord server ID, the bot's namespace that gets the Minecraft server's events, sent to it as \`/api/<namespace ID>/minecraft/events\`; unset, the events are dropped`,
    rawValue: process.env.CACTU_DISCORD_ID,
    optional: true,
    parser: envValue => {
      if (!/^\d{17,20}$/.test( envValue )) throw new Error( `CACTU_DISCORD_ID must be a Discord server ID` )
      return envValue
    },
  },
  CACTU_FRONTEND_ORIGIN: {
    description: `The frontend's public origin (e.g. https://cactu.cc): the Discord bot's login links lead there, and the backend tells it to drop its cached pages after a save (with CACTU_ADMIN_SECRET, which it must share); unset, there are no login links and the pages refresh only when their cache expires`,
    rawValue: process.env.CACTU_FRONTEND_ORIGIN,
    optional: true,
  },
  CACTU_FRONTEND_INTERNAL_ORIGIN: {
    description: `The frontend's origin as the backend reaches it (e.g. http://frontend:3000 in a Docker network), for dropping its cached pages; unset, CACTU_FRONTEND_ORIGIN is used`,
    rawValue: process.env.CACTU_FRONTEND_INTERNAL_ORIGIN,
    optional: true,
  },
})

export default config
