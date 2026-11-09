import { createTranslator } from "@fet/translation"
import { createPuffs as puffs, createRollingGround as rollingGround } from "@fet/pixelWorld"
import { createStandInSheet } from "../standIn"
import { createProps as props } from "../props"
import translation from "./_translation"
import type { Character } from "../types"

const t = createTranslator( translation )

/** A stand-in until its sprite sheet is drawn */
const sheet = createStandInSheet({
  width: 30,
  height: 30,
  body: { shape:`blob`, x:15, y:14, rx:11, ry:10 },
  feet: false,
  palette: { o:`#000000`, l:`#3a3a4a`, b:`#1a1a22`, s:`#0e0e14`, w:`#c8f0ff`, k:`#c8f0ff` },
  parts: [
    {
      type: `map`,
      x: 5,
      y: 24,
      rows: [
        `bbbbbbbbbbbbbbbbbbbb`,
        `bb.bbb.bbb.bbb.bbb.b`,
        `b...b...b...b....b..`,
      ],
    },
  ],
  eyes: { y:13, gap:5, style:`glow` },
})

const blacky:Character = {
  name: `Blacky`,
  note: () => t( `note` ),
  sheet,
  world: {
    base: `#0a0a10`,
    glow: `#8a8ab0`,
    terrain: puffs(),
    colors: {
      farHills: `#121218`,
      nearHills: `#0e0e14`,
      nearRim: `#22222e`,
      ground: `#0e0e14`,
      groundRim: `#2c2c3a`,
      pebble: `#1a1a22`,
    },
    props: props(
      // In the sky
      [ `shadowWisp`, 0.14, { y:0.4, twinkle:true } ],
      [ `shadowWisp`, 0.36, { y:0.2, scale:2, twinkle:true } ],
      [ `shadowWisp`, 0.58, { y:0.66, twinkle:true } ],
      [ `shadowWisp`, 0.86, { y:0.34, scale:2, twinkle:true } ],
      [ `eyesInDark`, 0.2,  { y:0.84, twinkle:true } ],
      [ `eyesInDark`, 0.48, { y:0.88, twinkle:true } ],
      [ `eyesInDark`, 0.9,  { y:0.86, twinkle:true } ],

      // Far away, behind the near hills
      [ `deadTree`,   0.26, { back:true, scale:6, far:0.3 } ],
      [ `deadTree`,   0.78, { back:true, scale:7, far:0.3 } ],

      // On the ground
      [ `deadTree`,   0.04 ],
      [ `deadTree`,   0.16 ],
      [ `shadowWisp`, 0.3 ],
      [ `deadTree`,   0.44 ],
      [ `deadTree`,   0.62 ],
      [ `shadowWisp`, 0.72 ],
      [ `deadTree`,   0.9 ],
    ),
    walkers: [
      { sheet, startX:0.3, walkRange:[ 0, 1 ], speed:6 },
      { sheet, startX:0.74, walkRange:[ 0, 1 ], speed:7, phase:2 },
    ],
    ground: rollingGround(),
    scatter: [
      [ `shadowWisp`, 14, { twinkle:true } ],
      [ `eyesInDark`, 8, { twinkle:true } ],
    ],
  },
}

export default blacky
