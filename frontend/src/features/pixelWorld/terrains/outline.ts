import type { HillLayer } from "../types"

/**
 * The hills' tops over every column of the layer, from a height function: `heightAt( x, seed )` gives 0 (the base) to 1 (the
 * full amplitude) at `x`, a column already divided by the layer's stretch
 */
export function createOutline( layer:HillLayer, heightAt:(x:number, seed:number) => number ) {
  const { width, baseY, amplitude, seed, stretch } = layer
  return Array.from( { length:width }, (_, x) => baseY - Math.round( heightAt( x / stretch, seed ) * amplitude ) )
}
