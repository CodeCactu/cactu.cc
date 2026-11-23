export type Point = {
  x: number
  y: number
}

export type Size = {
  width: number
  height: number
}

/** Where the image's top left corner lies in the box, in px, and how many px one image pixel takes */
export type MapView = {
  x: number
  y: number
  scale: number
}

const MAX_SCALE = 32
const FIT_MARGIN = 16

/** The whole image in the box, centred */
export function fitView( box:Size, image:Size ) {
  const scale = Math.min( (box.width - FIT_MARGIN * 2) / image.width, (box.height - FIT_MARGIN * 2) / image.height )
  return { x:(box.width - image.width * scale) / 2, y:(box.height - image.height * scale) / 2, scale }
}

/** Scaled by `factor` around `at` (a point in the box, which stays over the same image pixel), between `minScale` and 32 */
export function zoomView( view:MapView, factor:number, at:Point, minScale:number ) {
  const scale = Math.min( MAX_SCALE, Math.max( minScale, view.scale * factor ) )
  const ratio = scale / view.scale

  return { x:at.x - (at.x - view.x) * ratio, y:at.y - (at.y - view.y) * ratio, scale }
}

/** The image pixel under a point of the box, in fractions */
export function findPixel( view:MapView, at:Point ) {
  return { x:(at.x - view.x) / view.scale, y:(at.y - view.y) / view.scale }
}
