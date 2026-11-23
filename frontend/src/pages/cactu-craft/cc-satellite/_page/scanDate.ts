import { defaultLanguage } from "@fet/translation"
import type { CactuSatelliteScan } from "@fet/backends/cactu"

const dateFormat = new Intl.DateTimeFormat( defaultLanguage, { dateStyle:`long`, timeStyle:`short` } )

/** In the viewer's time zone */
export function formatScanDate( scan:CactuSatelliteScan ) {
  return dateFormat.format( new Date( scan.renderedAt ) )
}
