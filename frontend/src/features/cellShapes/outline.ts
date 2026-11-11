/*
  Shapes laid out as cells of a grid and drawn with round corners. A shape is a function telling which cells are inside;
  its outline is traced into orthogonal loops, and every loop becomes an SVG path whose corners are rounded: convex corners
  with one radius, concave ones with another, like letters built from straight strokes meeting in round corners.
*/

export type Point = { x: number, y: number }
export type IsInside = (x:number, y:number) => boolean

/** Corner radii in px, and how far the corners bulge (0.55 is a circle; more is squarer) */
export type Curve = { convex: number, concave: number, roundness: number }

type Edge = { x1: number, y1: number, x2: number, y2: number }

/**
 * The outline of the cells where `isInside( x, y )` is true, between `from` and `to` (cells, `to` exclusive), as loops of
 * corner points in cells. Outer outlines run clockwise and holes counterclockwise, so all loops together make one shape
 * (`nonzero` or `evenodd`). Loops are sorted from the largest
 */
export function traceCells( isInside:IsInside, from:Point, to:Point ) {
  const edges = new Map<string, Edge[]>()
  const add = (x1:number, y1:number, x2:number, y2:number) => {
    const key = `${x1},${y1}`
    edges.set( key, [ ...edges.get( key ) ?? [], { x1, y1, x2, y2 } ] )
  }

  const isInRange = (x:number, y:number) => x >= from.x && y >= from.y && x < to.x && y < to.y && isInside( x, y )

  // Every side of an inside cell that faces outside, oriented so the inside is on its right (clockwise on screen)
  for (let y = from.y;  y < to.y;  y++) for (let x = from.x;  x < to.x;  x++) {
    if (!isInRange( x, y )) continue
    if (!isInRange( x, y - 1 )) add( x, y, x + 1, y )
    if (!isInRange( x + 1, y )) add( x + 1, y, x + 1, y + 1 )
    if (!isInRange( x, y + 1 )) add( x + 1, y + 1, x, y + 1 )
    if (!isInRange( x - 1, y )) add( x, y + 1, x, y )
  }

  const loops:Point[][] = []

  while (edges.size) {
    const [ startKey ] = edges.keys()
    const points:Point[] = []
    let key = startKey!
    let previous:Edge | null = null

    do {
      const list = edges.get( key )!

      // Where two loops touch at a corner, keep turning right, so each loop stays one simple shape
      const index = !previous || list.length <= 1 ? 0 : Math.max( 0, list.findIndex( edge => calculateCrossProduct( previous!, edge ) > 0 ) )
      const [ edge ] = list.splice( index, 1 ) as [Edge]
      if (!list.length) edges.delete( key )

      points.push({ x:edge.x1, y:edge.y1 })
      previous = edge
      key = `${edge.x2},${edge.y2}`
    } while (key !== startKey && edges.has( key ))

    loops.push( removeStraightPoints( points ) )
  }

  return loops.toSorted( (a, b) => calculatePolygonArea( b ) - calculatePolygonArea( a ) )
}

/**
 * An SVG path through the corners of a clockwise orthogonal polygon (in px), every corner rounded: convex corners with
 * `curve.convex`, concave ones with `curve.concave`. Where two corners share a short side, both shrink in proportion
 */
export function createRoundedPath( points:Point[], curve:Curve ) {
  const count = points.length
  if (count < 3) return ``

  const corners = points.map( (point, index) => {
    const before = points.at( index - 1 )!
    const after = points[ (index + 1) % count ]!
    const inDirection = normalizeVector( point.x - before.x, point.y - before.y )
    const outDirection = normalizeVector( after.x - point.x, after.y - point.y )
    const isConvex = inDirection.x * outDirection.y - inDirection.y * outDirection.x > 0

    return { point, inDirection, outDirection, radius:isConvex ? curve.convex : curve.concave }
  } )

  // Two corners on one side share its length in proportion to the radii they want
  const fitted = corners.map( (corner, index) => {
    const before = corners.at( index - 1 )!
    const after = corners[ (index + 1) % count ]!
    const inShare = measureDistance( before.point, corner.point ) * calculateShare( corner.radius, before.radius )
    const outShare = measureDistance( corner.point, after.point ) * calculateShare( corner.radius, after.radius )

    return Math.min( corner.radius, inShare, outShare )
  } )

  const formatPoint = (corner:Point, offset:number, direction:Point, sign:number) => `${roundToTenth( corner.x + direction.x * offset * sign )} ${roundToTenth( corner.y + direction.y * offset * sign )}`

  const segments = corners.map( (corner, index) => {
    const radius = fitted[ index ]!
    const start = formatPoint( corner.point, radius, corner.inDirection, -1 )
    const control1 = formatPoint( corner.point, radius * (1 - curve.roundness), corner.inDirection, -1 )
    const control2 = formatPoint( corner.point, radius * (1 - curve.roundness), corner.outDirection, 1 )
    const end = formatPoint( corner.point, radius, corner.outDirection, 1 )

    return `${index ? `L` : `M`}${start}C${control1} ${control2} ${end}`
  } )

  return `${segments.join( `` )}Z`
}

/**
 * One SVG path (`evenodd`) of every loop of the cells, scaled from cells to px by `cellSize` and moved by `offset` px
 */
export function createCellsPath( isInside:IsInside, from:Point, to:Point, cellSize:number, curve:Curve, offset:Point = { x:0, y:0 } ) {
  const loops = traceCells( isInside, from, to )
  const convertToPx = (loop:Point[]) => loop.map( ({ x, y }) => ({ x:x * cellSize - offset.x, y:y * cellSize - offset.y }) )

  return loops.map( loop => createRoundedPath( convertToPx( loop ), curve ) ).join( `` )
}

/** The part of a side a corner of `radius` may take, next to one of `otherRadius` */
function calculateShare( radius:number, otherRadius:number ) {
  return radius + otherRadius ? radius / (radius + otherRadius) : 0
}

function calculateCrossProduct( a:Edge, b:Edge ) {
  return (a.x2 - a.x1) * (b.y2 - b.y1) - (a.y2 - a.y1) * (b.x2 - b.x1)
}

function removeStraightPoints( points:Point[] ) {
  return points.filter( (point, index) => {
    const before = points.at( index - 1 )!
    const after = points[ (index + 1) % points.length ]!

    return !((before.x === point.x && point.x === after.x) || (before.y === point.y && point.y === after.y))
  } )
}

function calculatePolygonArea( points:Point[] ) {
  const doubled = points.reduce( (sum, point, index) => {
    const next = points[ (index + 1) % points.length ]!
    return sum + point.x * next.y - next.x * point.y
  }, 0 )

  return Math.abs( doubled ) / 2
}

function normalizeVector( x:number, y:number ) {
  const length = Math.hypot( x, y ) || 1
  return { x:x / length, y:y / length }
}

function measureDistance( a:Point, b:Point ) {
  return Math.hypot( b.x - a.x, b.y - a.y )
}

function roundToTenth( value:number ) {
  return Math.round( value * 10 ) / 10
}
