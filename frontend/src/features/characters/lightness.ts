import { liftToFloor } from "@lib/color"

/**
 * The least lightness (CIE L*, 0 to 100) of a world's darkest layers, against the void's L* 3: the sky's top two colours,
 * the far hills (and the clay bands on them), the near hills with the ground, and the rims along their tops. A darker layer
 * is brightened in its own hue up to its floor, so every world keeps its colours and its night, and the zone's cut edges
 * still read
 */
export const LIGHTNESS_FLOOR = { sky:[ 8, 11 ], far:15, near:17, rim:30 }

/** Every colour lifted to the floor */
export function liftAllToFloor( colors:string[], floor:number ) {
  return colors.map( color => liftToFloor( color, floor ) )
}
