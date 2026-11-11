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
  CACTU_FRONTEND_ORIGIN: {
    description: `The frontend's origin (e.g. https://cactu.cc), told after a save to drop its cached pages (with CACTU_ADMIN_SECRET, which it must share); unset, the pages refresh only when their cache expires`,
    rawValue: process.env.CACTU_FRONTEND_ORIGIN,
    optional: true,
  },
})

export default config
