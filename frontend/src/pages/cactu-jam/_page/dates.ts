import { defaultLanguage } from "@fet/translation"

/** The jam's times are Polish, wherever the page is rendered or read */
const TIME_ZONE = `Europe/Warsaw`

/** A date as the jam page writes it, in Polish time: `formatDate( date, { day:`numeric`, month:`long` } )` */
export function formatDate( date:Date, options:Intl.DateTimeFormatOptions ) {
  return new Intl.DateTimeFormat( defaultLanguage, { ...options, timeZone:TIME_ZONE } ).format( date )
}
