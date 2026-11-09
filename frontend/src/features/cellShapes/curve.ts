/**
 * A smooth curve through points [ y, x ] (y increasing), read at y: cubic pieces with Catmull-Rom slopes, so it passes
 * every point without corners. A hole's edge follows it, cut in blocks
 */
export function interpolateCurve( points:[y:number, x:number][], y:number ) {
  const getPoint = (index:number) => points[ Math.max( 0, Math.min( points.length - 1, index ) ) ]!
  const found = points.findIndex( (_, index) => y < (points[ index + 1 ]?.[ 0 ] ?? Infinity) )
  const index = Math.max( 0, Math.min( points.length - 2, found ) )
  const [ y0, x0 ] = getPoint( index )
  const [ y1, x1 ] = getPoint( index + 1 )

  const getSlope = (at:number) => {
    const [ beforeY, beforeX ] = getPoint( at - 1 )
    const [ afterY, afterX ] = getPoint( at + 1 )

    return (afterX - beforeX) / (afterY - beforeY)
  }

  // How far y is between the two points: 0 at the first, 1 at the second
  const span = y1 - y0
  const progress = Math.min( 1, Math.max( 0, (y - y0) / span ) )

  // Cubic Hermite interpolation: x is a weighted sum of both points' x and of the slopes they leave and enter with. The
  // weights shift as progress goes from 0 to 1: the start point's falls from 1 to 0 and the end point's rises from 0 to 1,
  // both easing in and out; the slopes' weights are 0 at both ends and bend the curve between them
  const startWeight = 2 * progress ** 3 - 3 * progress ** 2 + 1
  const endWeight = -2 * progress ** 3 + 3 * progress ** 2
  const startSlopeWeight = progress ** 3 - 2 * progress ** 2 + progress
  const endSlopeWeight = progress ** 3 - progress ** 2

  // Slopes are in x per y, so they are scaled by the span to count in x
  return startWeight * x0 + endWeight * x1 + startSlopeWeight * span * getSlope( index ) + endSlopeWeight * span * getSlope( index + 1 )
}
