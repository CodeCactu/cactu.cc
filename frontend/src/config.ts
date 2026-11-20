import "@fet/serverOnly"
import { prepareConfig } from "@lib/prepareConfig"
import { clientConfig } from "./config.client"

export const [ serverConfig ] = prepareConfig( {
  CACTU_FRONTEND_SECRET: {
    description: `The backend's CACTU_FRONTEND_SECRET, for clearing cached pages; if unset, nobody can clear them`,
    rawValue: process.env.CACTU_FRONTEND_SECRET,
    optional: true,
  },
}, { inherited:clientConfig } )
