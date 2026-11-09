import { createTranslator } from "@fet/translation"
import { createMesa as mesa, createFlatGround as flatGround } from "@fet/pixelWorld"
import zabek from "../zabek"
import { createStandInSheet } from "../standIn"
import { createProps as props } from "../props"
import { liftAllToFloor, LIGHTNESS_FLOOR } from "../lightness"
import translation from "./_translation"
import type { Character } from "../types"

const t = createTranslator( translation )

/** A stand-in until its sprite sheet is drawn */
const sheet = createStandInSheet({
  width: 30,
  height: 32,
  body: { shape:`round`, x:15, y:19, rx:11, ry:10 },
  palette: { o:`#2a2410`, h:`#f2f2f2`, g:`#c8c8c8`, l:`#f6e08a`, b:`#e8c43a`, s:`#b8902a`, v:`#9fe8ff`, r:`#2a2410`, w:`#ffffff`, k:`#14302a` },
  parts: [
    { type:`ellipse`, x:15, y:10, rx:10, ry:5, key:`h` },
    { type:`rect`, x:3, y:13, w:24, h:1, key:`g` },
    { type:`rect`, x:6, y:15, w:18, h:5, key:`v` },
    {
      type: `map`,
      x: 13,
      y: 22,
      rows: [
        `.r.r.`,
        `rr.rr`,
        `..r..`,
        `.rrr.`,
      ],
    },
  ],
  eyes: { y:16, gap:4 },
})

const klimax:Character = {
  name: `Klimax`,
  note: () => t( `note` ),
  sheet,
  world: {
    base: `#141c14`,
    glow: `#c8f04a`,
    terrain: mesa({ bands:liftAllToFloor( [ `#1f2a1c`, `#24301f`, `#1a2418`, `#2a3424` ], LIGHTNESS_FLOOR.far ) }),
    colors: {
      farHills: `#1f2a1c`,
      nearHills: `#161f14`,
      ground: `#161f14`,
      groundRim: `#3f5a2a`,
      pebble: `#c8f04a`,
    },
    props: props(
      // In the sky
      [ `steam`,        0.28, { y:0.3, scale:3, twinkle:true } ],
      [ `steam`,        0.37, { y:0.45, scale:2, twinkle:true } ],

      // Far away, behind the near hills
      [ `coolingTower`, 0.26, { back:true, scale:6, far:0.35 } ],
      [ `coolingTower`, 0.36, { back:true, scale:4, far:0.5 } ],
      [ `pylon`,        0.8,  { back:true, scale:5, far:0.45 } ],

      // On the ground
      [ `wasteBarrel`,  0.05 ],
      [ `pylon`,        0.12 ],
      [ `wasteBarrel`,  0.18 ],
      [ `lab`,          0.46 ],
      [ `wasteBarrel`,  0.55 ],
      [ `flask`,        0.6 ],
      [ `pylon`,        0.7 ],
      [ `wasteBarrel`,  0.88 ],
      [ `wasteBarrel`,  0.9 ],
    ),
    walkers: [
      { sheet, startX:0.2, walkRange:[ 0, 1 ], speed:5 },
      { sheet:zabek.sheet, startX:0.6, walkRange:[ 0, 1 ], speed:6, phase:2 },
      { sheet, startX:0.85, walkRange:[ 0, 1 ], speed:4, phase:3 },
    ],
    ground: flatGround(),
    scatter: [
      [ `steam`, 8 ],
      [ `spark`, 12, { twinkle:true, palette:{ c:`#c8f04a` } } ],
    ],
  },
}

export default klimax
