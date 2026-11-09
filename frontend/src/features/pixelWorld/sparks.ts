import { getDitherLevel } from "./canvas"
import type { SparkKind } from "./types"

/*
  What the pointer's trail sheds. A spark kind is an object (`SparkKind`, types.ts): how long one lives, and how it is drawn
  as it ages. Each moves in whole pixels and is gone at the end of its life
*/

/** A + that shrinks to a pixel where it was shed */
export const twinkleSpark:SparkKind = {
  life: 650,
  draw( ctx, { x, y }, age ) {
    ctx.fillRect( x, y, 1, 1 )
    if (age >= 0.5) return

    ctx.fillRect( x - 1, y, 1, 1 )
    ctx.fillRect( x + 1, y, 1, 1 )
    ctx.fillRect( x, y - 1, 1, 1 )
    ctx.fillRect( x, y + 1, 1, 1 )
  },
}

/** A flake falling and swaying */
export const snowSpark:SparkKind = {
  life: 1700,
  draw( ctx, { x, y, phase }, _, seconds ) {
    ctx.fillRect( Math.round( x + Math.sin( seconds * 2.4 + phase ) * 3 ), Math.round( y + seconds * 9 ), 1, 1 )
  },
}

/** A light rising slowly and blinking */
export const fireflySpark:SparkKind = {
  life: 1900,
  draw( ctx, { x, y, phase }, _, seconds ) {
    if (Math.sin( seconds * 9 + phase ) < -0.3) return
    ctx.fillRect( Math.round( x + Math.sin( seconds * 2.4 + phase ) * 5 ), Math.round( y - seconds * 4 ), 1, 1 )
  },
}

/** A spark rising and dimming in the Bayer pattern */
export const emberSpark:SparkKind = {
  life: 1100,
  draw( ctx, { x, y, phase }, age, seconds ) {
    const emberX = Math.round( x + Math.sin( seconds * 2.4 + phase ) * 2 )
    const emberY = Math.round( y - seconds * 12 )

    if (age > 0.6 && getDitherLevel( emberX, emberY ) < (age - 0.6) * 40) return
    ctx.fillRect( emberX, emberY, 1, 1 )
  },
}
