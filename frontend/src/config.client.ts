import { prepareConfig } from "@lib/prepareConfig"

/** An environment variable: the server's own, or else the one Vite read from `.env` */
function readEnv( name:string ): undefined | string {
  return (typeof process === `undefined` ? undefined : process.env[ name ]) ?? import.meta.env[ name ]
}

export const [ clientConfig ] = prepareConfig({
  BACKEND_ORIGIN: {
    rawValue: readEnv( `BACKEND_ORIGIN` ),
  },
  DISCORD_CLIENT_ID: {
    description: `The Discord app users log in with; public, so it has a default (Cactu's app)`,
    rawValue: readEnv( `DISCORD_CLIENT_ID` ),
  },
})
