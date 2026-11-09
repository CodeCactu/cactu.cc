import { createTranslator } from "@fet/translation"
import { createMesa as mesa, createFlatGround as flatGround } from "@fet/pixelWorld"
import { createStandInSheet } from "../standIn"
import { createProps as props } from "../props"
import { liftAllToFloor, LIGHTNESS_FLOOR } from "../lightness"
import translation from "./_translation"
import type { Character } from "../types"

const t = createTranslator( translation )

/** A stand-in until its sprite sheet is drawn */
const sheet = createStandInSheet({
  width: 32,
  height: 32,
  body: { shape:`round`, x:16, y:20, rx:11, ry:9 },
  palette: { o:`#2a1a24`, r:`#b03a5a`, h:`#8a6a40`, l:`#f0c8a8`, b:`#d89a78`, s:`#a86a50`, y:`#ffe14a`, g:`#4fbf6a`, c:`#4a8aff`, w:`#ffffff`, k:`#2a1a24` },
  parts: [
    { type:`ellipse`, x:14, y:10, rx:9, ry:3, key:`r` },
    { type:`rect`, x:14, y:5, w:2, h:3, key:`r` },
    {
      type: `map`,
      x: 24,
      y: 12,
      rows: [
        `....yy`,
        `...yyy`,
        `..hh..`,
        `.hh...`,
        `hh....`,
      ],
    },
  ],
  marks: [ [ 9, 24, `y` ], [ 11, 26, `g` ], [ 12, 26, `g` ], [ 20, 25, `c` ], [ 21, 25, `c` ], [ 21, 26, `c` ] ],
  eyes: { y:18, gap:5 },
  mouth: { y:23, type:`smile`, width:4 },
})

const murshtin:Character = {
  name: `Murshtin`,
  note: () => t( `note` ),
  sheet,
  world: {
    base: `#1c1416`,
    glow: `#f08a5a`,
    terrain: mesa({ bands:liftAllToFloor( [ `#2a1e20`, `#33242a`, `#24181c`, `#3a2a2c` ], LIGHTNESS_FLOOR.far ) }),
    colors: {
      farHills: `#2a1e20`,
      nearHills: `#22181a`,
      ground: `#22181a`,
      groundRim: `#8a3a2a`,
      pebble: `#3a2a2c`,
    },
    props: props(
      // Far away, behind the near hills
      [ `wall`,     0.24, { back:true, scale:5, far:0.45 } ],
      [ `mural`,    0.72, { back:true, scale:5, far:0.3 } ],

      // On the ground
      [ `wall`,     0.04 ],
      [ `easel`,    0.13 ],
      [ `paintCan`, 0.17 ],
      [ `mural`,    0.34 ],
      [ `paintCan`, 0.44 ],
      [ `wall`,     0.52 ],
      [ `easel`,    0.62 ],
      [ `mural`,    0.84 ],
      [ `paintCan`, 0.94 ],
    ),
    walkers: [
      { sheet, startX:0.2, walkRange:[ 0, 1 ], speed:4 },
      { sheet, startX:0.7, walkRange:[ 0, 1 ], speed:3, phase:2 },
    ],
    ground: flatGround(),
    scatter: [
      [ `splat`, 14 ],
      [ `paintCan`, 2 ],
    ],
  },
}

export default murshtin
