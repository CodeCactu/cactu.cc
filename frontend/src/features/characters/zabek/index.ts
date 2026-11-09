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
  width: 34,
  height: 28,
  body: { shape:`round`, x:17, y:17, rx:14, ry:8 },
  palette: { o:`#14302a`, l:`#7fd6b5`, b:`#35a585`, s:`#25785f`, c:`#f4f7f9`, d:`#c9d2d8`, a:`#e05aa0`, w:`#ffffff`, k:`#14302a` },
  parts: [
    { type:`ellipse`, x:10, y:9, rx:4, ry:4, key:`b` },
    { type:`ellipse`, x:24, y:9, rx:4, ry:4, key:`b` },
    { type:`rect`, x:6, y:19, w:22, h:6, key:`c` },
    { type:`rect`, x:16, y:19, w:2, h:6, key:`d` },
  ],
  marks: [ [ 8, 14, `a` ], [ 27, 14, `a` ] ],
  eyes: { y:8, gap:7 },
  mouth: { y:15, type:`line`, width:8 },
})

const zabek:Character = {
  name: `Pooshek`,
  note: () => t( `note` ),
  sheet,
  world: {
    base: `#22161a`,
    glow: `#6fdba0`,
    terrain: mesa({ bands:liftAllToFloor( [ `#3a2228`, `#45282c`, `#321c22`, `#4d2e2e` ], LIGHTNESS_FLOOR.far ) }),
    colors: {
      farHills: `#3a2228`,
      nearHills: `#2a1a1f`,
      ground: `#2a1a1f`,
      groundRim: `#5a3028`,
      pebble: `#3a2026`,
    },
    props: props(
      // In the sky
      [ `spark`,     0.27, { y:0.5, twinkle:true } ],
      [ `spark`,     0.7,  { y:0.6, twinkle:true } ],
      [ `spark`,     0.9,  { y:0.3, twinkle:true } ],

      // Far away, behind the near hills
      [ `antenna`,   0.33, { back:true, scale:4, far:0.4 } ],
      [ `lab`,       0.12, { back:true, scale:3, far:0.45 } ],
      [ `coil`,      0.76, { back:true, scale:4, far:0.45 } ],

      // On the ground
      [ `antenna`,   0.02 ],
      [ `lab`,       0.06 ],
      [ `flask`,     0.15 ],
      [ `beaker`,    0.18 ],
      [ `gooBarrel`, 0.22 ],
      [ `coil`,      0.28 ],
      [ `gooBarrel`, 0.38 ],
      [ `flask`,     0.44 ],
      [ `beaker`,    0.55 ],
      [ `coil`,      0.62 ],
      [ `gooBarrel`, 0.68 ],
      [ `flask`,     0.76 ],
      [ `lab`,       0.82 ],
      [ `antenna`,   0.92 ],
      [ `beaker`,    0.96 ],
    ),
    walkers: [
      { sheet, startX:0.26, walkRange:[ 0, 1 ], speed:7 },
      { sheet, startX:0.72, walkRange:[ 0, 1 ], speed:5, phase:2 },
    ],
    ground: flatGround(),
    scatter: [
      [ `spark`, 12, { twinkle:true } ],
      [ `steam`, 4 ],
      [ `flask`, 3 ],
    ],
  },
}

export default zabek
