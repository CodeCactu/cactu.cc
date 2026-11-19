type Point = {
  x: number
  y: number
}

type FaceLayer = {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
}

const HAT_SCALE = 1.125
const SHADE = { inside:0.45, top:0, front:0.2, left:0.4 }

let faceLayer:undefined | FaceLayer

export function drawHeadIcon( canvas:HTMLCanvasElement, skin:HTMLCanvasElement ) {
  const ctx = canvas.getContext( `2d` )!
  const pixel = canvas.height / (16 * HAT_SCALE)
  const center = { x:canvas.width / 2, y:canvas.height / 2 }

  // Screen directions of the head's axes: to its left side, down, and to its back
  const axisX = { x:Math.cos( Math.PI / 6 ) * pixel, y:pixel / 2 }
  const axisY = { x:0, y:pixel }
  const axisZ = { x:Math.cos( Math.PI / 6 ) * pixel, y:-pixel / 2 }

  const hat = createIsoCube( center, HAT_SCALE, axisX, axisY, axisZ )
  const head = createIsoCube( center, 1, axisX, axisY, axisZ )
  const hatX = scale( axisX, HAT_SCALE )
  const hatY = scale( axisY, HAT_SCALE )
  const hatZ = scale( axisZ, HAT_SCALE )

  ctx.clearRect( 0, 0, canvas.width, canvas.height )
  ctx.imageSmoothingEnabled = false

  // The hat's inside shows through its transparent pixels
  drawIsoFace( ctx, skin, [ 56, 8 ], hat.back, scale( hatX, -1 ), hatY, SHADE.inside )
  drawIsoFace( ctx, skin, [ 32, 8 ], hat.backRight, scale( hatZ, -1 ), hatY, SHADE.inside )

  drawIsoFace( ctx, skin, [ 8, 0 ], head.top, axisX, scale( axisZ, -1 ), SHADE.top )
  drawIsoFace( ctx, skin, [ 8, 8 ], head.front, axisX, axisY, SHADE.front )
  drawIsoFace( ctx, skin, [ 16, 8 ], head.left, axisZ, axisY, SHADE.left )

  drawIsoFace( ctx, skin, [ 40, 0 ], hat.top, hatX, scale( hatZ, -1 ), SHADE.top )
  drawIsoFace( ctx, skin, [ 40, 8 ], hat.front, hatX, hatY, SHADE.front )
  drawIsoFace( ctx, skin, [ 48, 8 ], hat.left, hatZ, hatY, SHADE.left )

  ctx.setTransform( 1, 0, 0, 1, 0, 0 )
}

function createIsoCube( center:Point, size:number, axisX:Point, axisY:Point, axisZ:Point ) {
  const half = 4 * size
  const edge = 8 * size
  const frontTopRight = { x:center.x - half * (axisX.x + axisY.x + axisZ.x), y:center.y - half * (axisX.y + axisY.y + axisZ.y) }
  const backTopRight = add( frontTopRight, scale( axisZ, edge ) )

  return {
    front: frontTopRight,
    top: backTopRight,
    left: add( frontTopRight, scale( axisX, edge ) ),
    back: add( backTopRight, scale( axisX, edge ) ),
    backRight: backTopRight,
  }
}

function drawIsoFace( ctx:CanvasRenderingContext2D, skin:HTMLCanvasElement, texture:[x:number, y:number], origin:Point, axisU:Point, axisV:Point, shade:number ) {
  const [ textureX, textureY ] = texture
  const face = getFaceLayer()

  face.ctx.globalCompositeOperation = `source-over`
  face.ctx.clearRect( 0, 0, 8, 8 )
  face.ctx.drawImage( skin, textureX, textureY, 8, 8, 0, 0, 8, 8 )

  // Only the face's own pixels are darkened, so the transparent ones stay transparent
  face.ctx.globalCompositeOperation = `source-atop`
  face.ctx.fillStyle = `rgba( 0, 0, 0, ${shade} )`
  face.ctx.fillRect( 0, 0, 8, 8 )

  // A slight overlap hides the seams between faces
  ctx.setTransform( axisU.x, axisU.y, axisV.x, axisV.y, origin.x, origin.y )
  ctx.drawImage( face.canvas, 0, 0, 8, 8, -0.03, -0.03, 8.06, 8.06 )
}

function getFaceLayer() {
  if (faceLayer) return faceLayer

  const canvas = document.createElement( `canvas` )
  canvas.width = 8
  canvas.height = 8
  faceLayer = { canvas, ctx:canvas.getContext( `2d` )! }

  return faceLayer
}

function add( a:Point, b:Point ) {
  return { x:a.x + b.x, y:a.y + b.y }
}

function scale( point:Point, factor:number ) {
  return { x:point.x * factor, y:point.y * factor }
}
