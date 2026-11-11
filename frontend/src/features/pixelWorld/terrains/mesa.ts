import { createOutline } from "./outline"
import type { Terrain } from "../types"

/** Stepped table hills; far away their walls are striped with `bands` of clay, three rows each */
export function createMesa( { bands }:{ bands?: string[] } = {} ): Terrain {
  return {
    outline: layer => createOutline( layer, (x, seed) => {
      const block = Math.floor( x / 4 ) * 4
      return (Math.sin( block * 0.031 * seed + seed ) * 0.6 + Math.sin( block * 0.083 + seed * 2 ) * 0.4) * 0.5 + 0.5
    } ),

    paint( ctx, tops, layer ) {
      if (!bands?.length || !layer.isFar) return

      tops.forEach( (top, x) => {
        for (let y = top + 2;  y < layer.height;  y++) {
          ctx.fillStyle = bands[ Math.floor( y / 3 ) % bands.length ]!
          ctx.fillRect( x, y, 1, 1 )
        }
      } )
    },
  }
}
