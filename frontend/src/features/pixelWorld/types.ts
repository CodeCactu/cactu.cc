/* What a pixel world is made of. Positions given as fractions are of the world's width (x) or of its sky's height (y) */

export type Palette = Record<string, string>

/** A small picture as rows of palette keys; a key missing from the palette (like `.`) is transparent */
export type PixelMap = { rows: string[], palette: Palette }

/**
 * A pixel map standing on the ground at `x`. With `y` it hangs in the sky instead and moves less with the pointer; `twinkle`
 * blinks it like the stars, `scale` draws each of its pixels as a block, `back` puts it behind the near hills, far away
 */
export type Prop = PixelMap & { x: number, y?: number, scale?: number, back?: boolean, twinkle?: boolean }

/**
 * A character's sprite sheet: frames of `width` × `height` with 1 px between them, rows idle left, idle right, walk left,
 * walk right, 8 frames each. `source` is the sheet's URL, a canvas drawn in the browser, or a stand-in picture the sheet is
 * drawn from
 */
export type Sheet = { width: number, height: number, source: string | HTMLCanvasElement | PixelMap }

export type WorldCharacter = {
  sheet: Sheet
  startX: number
  /** Floats in the sky instead of walking, at `altitude` (a fraction of the sky's height) */
  isFloating?: boolean
  altitude?: number
  /** Where it walks to and fro (fractions of the width); without it, it stands still */
  walkRange?: [number, number]
  /** World px per second */
  speed?: number
  /** Puts its animation out of step with the others */
  phase?: number
  /** Makes it pickable: a click on it calls `onPick` instead of casting a spell, and the pointer over it shows `label` */
  onPick?: () => void
  label?: string
}

/** One row of hills being drawn: its canvas's size, its base line and height, and how its shape is varied and stretched */
export type HillLayer = { width: number, height: number, baseY: number, amplitude: number, seed: number, stretch: number, isFar: boolean }

/** How hills look (terrains/): their outline, and the details painted over them once filled (snow, clay bands) */
export type Terrain = {
  outline: (layer:HillLayer) => number[]
  paint?: (ctx:CanvasRenderingContext2D, tops:number[], layer:HillLayer) => void
}

/** The ground's surface under every column, at or above the ground line (grounds.ts) */
export type Ground = { surface: (width:number, groundY:number) => number[] }

export type Cactus = { x: number, size: number }

export type WorldColors = {
  /** The sky's steps, from the top down to the horizon */
  sky: string[]
  farHills: string
  farRim: string
  nearHills: string
  nearRim: string
  ground: string
  groundRim: string
  pebble: string
  star: string
  cloud: string
  cloudShade: string
  lineGray: string
  lineAccents: string[]
}

/** A glowing disc in the sky with dithered rings of light, at a fraction of the width (x) and of the sky (y) */
export type GlowingBody = { x: number, y: number, radius: number, color: string, rim?: string }

/** The sky's own art: auroras drifting across it, a glowing body, and shooting stars in the world's light */
export type SkyArt = { light: string, skyColor: string, aurora?: [string, string], body?: GlowingBody }

/** What a trail sheds (sparks.ts): how long one lives (ms), and how it looks `seconds` after it was shed, `age` 0 to 1 */
export type SparkKind = {
  life: number
  draw: (ctx:CanvasRenderingContext2D, spark:{ x: number, y: number, phase: number }, age:number, seconds:number) => void
}

/** The pointer's trail: the colours a pixel steps through as it ages, and the sparks it sheds */
export type TrailStyle = { ramp: string[], sparks?: { kind: SparkKind, color: string } }

export type WorldScene = {
  /** The size of one world pixel in CSS px */
  pixel: number
  /** In world pixels */
  groundHeight: number
  hillHeights: [far:number, near:number]
  terrain: Terrain
  /** Without it the near hills reach down to the bottom, and everything floats */
  ground: Ground | null
  /** How light the sky gets towards the horizon */
  horizonGlow: number
  lineCount: number
  driftingClouds: number
  cacti: Cactus[]
  props: Prop[]
  characters: WorldCharacter[]
  colors: WorldColors
  skyArt?: SkyArt
  /** Without it, the pointer leaves no trail */
  trail?: TrailStyle
}
