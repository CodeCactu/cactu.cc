import { createOutline } from "./outline"
import type { Terrain } from "../types"

/** Jagged mountains of uneven heights, their tall tops capped with `snow` */
export function createPeaks( { snow = `#ffffff` }:{ snow?: string } = {} ): Terrain {
  return {
    outline: layer => createOutline( layer, (x, seed) => {
      const period = 22 + seed * 10
      const shifted = x + seed * 13
      const slope = 1 - Math.abs( (shifted % period) / period * 2 - 1 )

      return slope * (0.55 + 0.45 * Math.sin( Math.floor( shifted / period ) * 2.1 + seed ) ** 2)
    } ),

    paint( ctx, tops, layer ) {
      ctx.fillStyle = snow

      tops.forEach( (top, x) => {
        if (layer.baseY - top >= layer.amplitude * 0.6) ctx.fillRect( x, top, 1, 2 + (x % 3 === 0 ? 1 : 0) )
      } )
    },
  }
}
