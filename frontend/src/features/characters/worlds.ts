import { seeded } from "@lib/core/functions"
import { mix, liftToFloor } from "@lib/color"
import { twinkleSpark, type Prop, type WorldCharacter, type WorldColors, type WorldScene } from "@fet/pixelWorld"
import { fadePalette, PROPS } from "./props"
import { LIGHTNESS_FLOOR } from "./lightness"
import { CHARACTERS, type CharacterId } from "./characters"
import type { Tint } from "@fet/theme"

/** What a page decides about a world: its pixel size, the ground's and the hills' heights, and where characters may go */
export type WorldLayout = {
  pixel: number
  groundHeight: number
  hillHeights: [far:number, near:number]
  lineCount: number
  /** Moves a character, e.g. out of what covers the world */
  placeCharacter?: (character:WorldCharacter) => WorldCharacter
}

/** The brand's dark plate: the drifting lines' grey comes from it */
const BRAND_DARK_FILL = `#2a2843`

const DEFAULT_COLORS:Omit<WorldColors, `sky` | `farRim` | `nearRim`> = {
  farHills: `#221e3e`,
  nearHills: `#17142c`,
  ground: `#0e0c1a`,
  groundRim: `#3a3462`,
  pebble: `#1c1930`,
  star: `#cfd6ff`,
  cloud: `#ffffff`,
  cloudShade: `#dfe6f6`,
  lineGray: mix( BRAND_DARK_FILL, `#ffffff`, 0.2 ),
  lineAccents: [ `#ca5b35`, `#4273b3`, `#7a55ff`, `#e5be4b` ],
}

const SPLAT_COLORS = [ `#ffe14a`, `#4a8aff`, `#4fbf6a`, `#e05a5a`, `#b07ce8` ]

/** The character's world, in its colours, laid out as the page wants it */
export function createWorldScene( id:CharacterId, layout:WorldLayout ): WorldScene {
  const world = CHARACTERS[ id ].world
  const { glow, base, ground, colors } = world
  const isMotionReduced = matchMedia( `(prefers-reduced-motion: reduce)` ).matches

  // The darkest layers are lifted to a floor of lightness, so the zone's cut edges still read against the void
  const sky = getSky( id ).map( (color, index) => liftToFloor( color, LIGHTNESS_FLOOR.sky[ index ] ?? 0 ) )
  const farHills = liftToFloor( colors.farHills, LIGHTNESS_FLOOR.far )
  const nearHills = liftToFloor( colors.nearHills, LIGHTNESS_FLOOR.near )
  const placeCharacter = layout.placeCharacter ?? (character => character)

  // Without ground nothing stands on it, everything floats. The hills' tops catch the character's light
  return {
    ...layout,
    terrain: world.terrain,
    ground,
    horizonGlow: 1.2,
    driftingClouds: world.driftingClouds ?? 0,
    cacti: ground ? world.cacti ?? [] : [],
    props: [ ...scatterProps( id ), ...world.props.filter( prop => ground || prop.y !== undefined ).map( prop => prop.far ? { ...prop, palette:fadePalette( prop.palette, base, prop.far ) } : prop ) ],
    characters: world.walkers.map( placeCharacter ),
    colors: {
      ...DEFAULT_COLORS,
      ...colors,
      sky,
      farHills,
      nearHills,
      ground: liftToFloor( colors.ground ?? DEFAULT_COLORS.ground, LIGHTNESS_FLOOR.near ),
      groundRim: liftToFloor( colors.groundRim ?? DEFAULT_COLORS.groundRim, LIGHTNESS_FLOOR.rim ),
      farRim: colors.farRim ?? mix( farHills, glow, 0.45 ),
      nearRim: liftToFloor( colors.nearRim ?? mix( nearHills, glow, 0.35 ), LIGHTNESS_FLOOR.rim ),
    },
    skyArt: { light:glow, skyColor:mix( base, glow, 0.1 ), ...world.skyArt ?? { aurora:[ glow, mix( glow, `#ffffff`, 0.35 ) ] } },
    trail: isMotionReduced ? undefined : { ramp:getTrailRamp( id ), sparks:world.trailSpark ?? { kind:twinkleSpark, color:mix( glow, `#ffffff`, 0.45 ) } },
  }
}

/** The page's colours while the character is shown: its light */
export function getTint( id:CharacterId ): Tint {
  return { glow:CHARACTERS[ id ].world.glow }
}

/** The colours a trail's pixel steps through as it ages: nearly white at the pointer, then the character's light, dimming into its sky */
export function getTrailRamp( id:CharacterId ) {
  const { glow } = CHARACTERS[ id ].world
  const sky = getSky( id )[ 1 ]!

  return [ mix( glow, `#ffffff`, 0.75 ), mix( glow, `#ffffff`, 0.4 ), glow, mix( glow, sky, 0.45 ), mix( glow, sky, 0.7 ) ]
}

/** The props scattered over a world's sky, at seeded places, so a world keeps its look between visits */
function scatterProps( id:CharacterId ): Prop[] {
  const random = seeded( [ ...id ].reduce( (sum, letter) => sum * 31 + letter.charCodeAt( 0 ), 7 ) )

  return CHARACTERS[ id ].world.scatter.flatMap( ([ name, count, options = {} ]) => Array.from( { length:count }, () => {
    const palette = name === `splat` ? { c:SPLAT_COLORS[ Math.floor( random() * SPLAT_COLORS.length ) ]! } : PROPS[ name ].palette
    return { ...PROPS[ name ], x:0.02 + random() * 0.94, y:0.04 + random() * 0.72, palette, ...options }
  } ) )
}

/** The character's own night, deep at the top and lit by its colour towards the horizon */
function getSky( id:CharacterId ) {
  const { base, glow } = CHARACTERS[ id ].world
  return [ mix( base, `#000000`, 0.3 ), base, mix( base, glow, 0.2 ), mix( base, glow, 0.38 ) ]
}
