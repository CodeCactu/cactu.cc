import type { Ground } from "./types"

/*
  The grounds a world can stand on. A ground is an object (`Ground`, types.ts) giving its surface under every column; a
  world without one (`ground: null`) has the near hills reach down to its bottom, and everything floats
*/

/** Level everywhere */
export function createFlatGround(): Ground {
  return { surface:(width, groundY) => Array.from( { length:width }, () => groundY ) }
}

/** Rolling gently, up to `wave` pixels above the ground line */
export function createRollingGround( wave = 8 ): Ground {
  return {
    surface: (width, groundY) => Array.from( { length:width }, (_, x) => {
      const rise = (Math.sin( x * 0.043 + 1 ) * 0.6 + Math.sin( x * 0.017 + 3 ) * 0.4 + 1) / 2
      return groundY - Math.round( rise * wave )
    } ),
  }
}
