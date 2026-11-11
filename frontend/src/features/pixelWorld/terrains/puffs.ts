import type { Terrain } from "../types"

/** A row of overlapping circles, like a cloud bank, a line of bushes or goo */
export function createPuffs(): Terrain {
  return {
    outline({ width, baseY, amplitude, seed }) {
      const tops = Array.from( { length:width }, () => baseY )
      let centerX = -6
      let index = 0

      while (centerX < width + 6) {
        const radius = Math.round( amplitude * (0.35 + 0.3 * (Math.sin( index * 1.7 + seed * 3 ) + 1) / 2) )
        const centerY = baseY - Math.round( amplitude * 0.25 * (Math.sin( index * 2.3 + seed ) + 1) / 2 )

        for (let x = Math.max( 0, centerX - radius );  x <= Math.min( width - 1, centerX + radius );  x++) {
          tops[ x ] = Math.min( tops[ x ]!, centerY - Math.floor( Math.sqrt( radius ** 2 - (x - centerX) ** 2 ) ) )
        }

        centerX += Math.max( 4, Math.round( radius * 1.3 ) )
        index++
      }

      return tops
    },
  }
}
