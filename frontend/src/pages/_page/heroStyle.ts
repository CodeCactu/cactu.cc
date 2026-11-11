import { SCREENS } from "@fet/theme"
import { roundDownToBlocks } from "@fet/cellShapes"
import { NAV_BOTTOM } from "./heroShape"

/**
 * The hero's height, known before any script runs: as tall as the window allows, in whole blocks of its hole (rounded down:
 * never taller), so it ends on the hole's own grid; on narrow screens down to the tab bar. The rail's navigation starts at its
 * bottom left, NAV_BOTTOM px above it, below the rail's top (24 px) and the signet's box (79 px); its own height is 226 px
 */
export function createHeroStyle() {
  return [
    `:root { --hero-height:${roundDownToBlocks( `max( 612px, min( 90vh, 972px ) )` )}; --rail-nav-offset:calc( var( --hero-height ) - ${NAV_BOTTOM}px - 226px - 24px - 79px ) }`,
    `@media (max-width: ${SCREENS.narrow}px) { :root { --hero-height:${roundDownToBlocks( `max( 504px, 100svh - var( --tab-bar-height ) )` )} } }`,
  ].join( `\n` )
}
