/** In skin pixels */
export type ModelPart = {
  /** The top left corner of the part's box layout in the skin */
  skin: [x:number, y:number]
  /** The same for its second layer */
  overlaySkin: [x:number, y:number]
  width: number
  height: number
  depth: number
  /** From the body's middle */
  x: number
  /** From the body's middle */
  y: number
  /** How much bigger the second layer is */
  inflation: number
}

/** In skin pixels; `turn` faces it out of the box, before it moves `distance` away from the box's middle */
export type ModelFace = {
  width: number
  height: number
  /** Where it lies in the skin */
  skin: [x:number, y:number]
  turn: string
  distance: number
}

/** CSS px per skin pixel */
export const MODEL_SCALE = 8
export const MODEL_HEIGHT = 32 * MODEL_SCALE

export function createModelParts( isSlim:boolean ): ModelPart[] {
  const armWidth = isSlim ? 3 : 4
  const armOffset = 4 + armWidth / 2

  return [
    { skin:[ 0, 0 ],   overlaySkin:[ 32, 0 ],  width:8,        height:8,  depth:8, x:0,          y:-10, inflation:1   },
    { skin:[ 16, 16 ], overlaySkin:[ 16, 32 ], width:8,        height:12, depth:4, x:0,          y:0,   inflation:0.5 },
    { skin:[ 40, 16 ], overlaySkin:[ 40, 32 ], width:armWidth, height:12, depth:4, x:-armOffset, y:0,   inflation:0.5 },
    { skin:[ 32, 48 ], overlaySkin:[ 48, 48 ], width:armWidth, height:12, depth:4, x:armOffset,  y:0,   inflation:0.5 },
    { skin:[ 0, 16 ],  overlaySkin:[ 0, 32 ],  width:4,        height:12, depth:4, x:-2,         y:12,  inflation:0.5 },
    { skin:[ 16, 48 ], overlaySkin:[ 0, 48 ],  width:4,        height:12, depth:4, x:2,          y:12,  inflation:0.5 },
  ]
}

/** In Minecraft's box layout from `corner` in the skin: front, back, right, left, top, bottom */
export function createBoxFaces( part:ModelPart, corner:[x:number, y:number] ): ModelFace[] {
  const { width, height, depth } = part
  const [ x, y ] = corner

  return [
    { skin:[ x + depth, y + depth ],             width,       height,       turn:`rotateY( 0deg )`,   distance:depth / 2  },
    { skin:[ x + depth * 2 + width, y + depth ], width,       height,       turn:`rotateY( 180deg )`, distance:depth / 2  },
    { skin:[ x, y + depth ],                     width:depth, height,       turn:`rotateY( -90deg )`, distance:width / 2  },
    { skin:[ x + depth + width, y + depth ],     width:depth, height,       turn:`rotateY( 90deg )`,  distance:width / 2  },
    { skin:[ x + depth, y ],                     width,       height:depth, turn:`rotateX( 90deg )`,  distance:height / 2 },
    { skin:[ x + depth + width, y ],             width,       height:depth, turn:`rotateX( -90deg )`, distance:height / 2 },
  ]
}

export function createOverlayScale({ width, height, depth, inflation }:ModelPart) {
  return `scale3d( ${(width + inflation) / width}, ${(height + inflation) / height}, ${(depth + inflation) / depth} )`
}
