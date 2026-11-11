import { loadCactuJamEdition, type CactuJamEdition } from "@fet/backends/cactu"

let edition = $state.raw<undefined | null | Promise<unknown> | CactuJamEdition>()

/**
 * The running edition as the browser knows it, for what only hints at the jam (the navigation's live light, the home page's
 * chip): asked once, on the first `load()`. With no edition, or no answer from the backend, `loaded` stays null and they
 * show nothing
 */
export const jamEdition = {
  get loaded() {
    return edition instanceof Promise ? null : edition ?? null
  },

  load() {
    if (edition !== undefined) return

    edition = loadCactuJamEdition().then( loadedEdition => edition = loadedEdition, () => edition = null )
  },
}
