import { createTranslator } from "@fet/translation"
import { createDunes as dunes, createRollingGround as rollingGround } from "@fet/pixelWorld"
import { createStandInSheet } from "../standIn"
import { createProps as props } from "../props"
import translation from "./_translation"
import type { Character } from "../types"

const t = createTranslator( translation )

/** A stand-in until its sprite sheet is drawn */
const sheet = createStandInSheet({
  width: 32,
  height: 30,
  body: { shape:`round`, x:16, y:16, rx:13, ry:11 },
  palette: { o:`#3a2c08`, l:`#fff2a8`, b:`#f2d24a`, s:`#c8a42a`, c:`#d8b43a`, w:`#ffffff`, k:`#3a2c08` },
  parts: [
    { type:`ellipse`, x:9, y:9, rx:2, ry:1, key:`c` },
    { type:`ellipse`, x:23, y:22, rx:2, ry:2, key:`c` },
    { type:`ellipse`, x:21, y:8, rx:1, ry:1, key:`c` },
    { type:`ellipse`, x:8, y:21, rx:1, ry:1, key:`c` },
  ],
  eyes: { y:14, gap:5, style:`grumpy` },
  mouth: { y:21, type:`frown`, width:6 },
})

const mergatic:Character = {
  name: `Mergatic`,
  note: () => t( `note` ),
  sheet,
  world: {
    base: `#17150f`,
    glow: `#f2d24a`,
    terrain: dunes(),
    colors: {
      farHills: `#24242f`,
      nearHills: `#1c1c26`,
      ground: `#1c1c26`,
      groundRim: `#5a5a70`,
      pebble: `#3a3a4a`,
    },
    props: props(
      // In the sky
      [ `moon`,     0.14, { y:0.1, scale:6, palette:{ m:`#f6e08a`, s:`#d8b43a` } } ],

      // Far away, behind the near hills
      [ `statue`,   0.3,  { back:true, scale:6, far:0.4 } ],

      // On the ground
      [ `rock`,     0.05, { palette:{ r:`#4a4a5a`, l:`#6a6a7a`, s:`#2a2a36` } } ],
      [ `artFrame`, 0.12 ],
      [ `statue`,   0.2 ],
      [ `rock`,     0.4,  { palette:{ r:`#4a4a5a`, l:`#6a6a7a`, s:`#2a2a36` } } ],
      [ `artFrame`, 0.5 ],
      [ `statue`,   0.64 ],
      [ `artFrame`, 0.82 ],
      [ `rock`,     0.92, { palette:{ r:`#4a4a5a`, l:`#6a6a7a`, s:`#2a2a36` } } ],
    ),
    walkers: [
      { sheet, startX:0.3, walkRange:[ 0, 1 ], speed:2 },
      { sheet, startX:0.8, walkRange:[ 0, 1 ], speed:3, phase:3 },
    ],
    ground: rollingGround(),
    scatter: [
      [ `spark`, 14, { twinkle:true, palette:{ c:`#f2d24a` } } ],
      [ `crescent`, 2 ],
      [ `artFrame`, 2 ],
    ],
  },
}

export default mergatic
