import { createOutline } from "./outline"
import type { Terrain } from "../types"

/** Smooth, slow waves of sand */
export function createDunes(): Terrain {
  return {
    outline: layer => createOutline( layer, (x, seed) => (Math.sin( x * 0.016 * seed + seed ) * 0.6 + Math.sin( x * 0.041 + seed * 2 ) * 0.4) * 0.5 + 0.5 ),
  }
}
