import "@fet/serverOnly"
import { prepareConfig } from "@lib/prepareConfig"
import { clientConfig } from "./config.client"

export const [ serverConfig ] = prepareConfig( {
  CACTU_ADMIN_SECRET: {
    description: `The backend's admin secret, which the backend sends to drop cached pages after a save; unset, no one may`,
    rawValue: process.env.CACTU_ADMIN_SECRET,
    optional: true,
  },
}, { inherited:clientConfig } )
