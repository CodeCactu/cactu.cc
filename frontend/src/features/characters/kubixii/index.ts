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
  height: 33,
  body: { shape:`round`, x:15, y:21, rx:11, ry:9 },
  palette: { o:`#102a30`, p:`#f08a3a`, v:`#b07ce8`, q:`#4aa8ff`, l:`#8ae0e8`, b:`#3fb8c8`, s:`#23808c`, w:`#ffffff`, k:`#102a30` },
  parts: [
    { type:`ellipse`, x:15, y:5, rx:7, ry:3, key:`p` },
    { type:`ellipse`, x:15, y:5, rx:5, ry:1.6, key:`v` },
    { type:`ellipse`, x:7, y:24, rx:2, ry:1, key:`q` },
    { type:`ellipse`, x:23, y:24, rx:2, ry:1, key:`q` },
  ],
  eyes: { y:19, gap:5 },
  mouth: { y:25, type:`o` },
})

const kubixii:Character = {
  name: `Kubixii`,
  note: () => t( `note` ),
  sheet,
  world: {
    base: `#120f24`,
    glow: `#b07ce8`,
    terrain: puffs(),
    colors: {
      farHills: `#1d1838`,
      nearHills: `#171330`,
      nearRim: `#3a2f6a`,
      ground: `#171330`,
      groundRim: `#4aa8ff`,
      pebble: `#f08a3a`,
    },
    props: props(
      // In the sky
      [ `portal`, 0.2,  { y:0.18, scale:3 } ],
      [ `portal`, 0.82, { y:0.3, scale:3, palette:{ p:`#4aa8ff`, v:`#b07ce8` } } ],
      [ `cube`,   0.3,  { y:0.36, twinkle:true } ],
      [ `cube`,   0.42, { y:0.6, scale:2 } ],
      [ `cube`,   0.7,  { y:0.5, twinkle:true } ],
      [ `cube`,   0.92, { y:0.66, scale:2 } ],
      [ `cube`,   0.1,  { y:0.58, twinkle:true } ],

      // Far away, behind the near hills
      [ `portal`, 0.5,  { back:true, scale:5, far:0.4 } ],

      // On the ground
      [ `portal`, 0.08 ],
      [ `cube`,   0.16 ],
      [ `cube`,   0.18 ],
      [ `portal`, 0.4,  { palette:{ p:`#4aa8ff`, v:`#b07ce8` } } ],
      [ `cube`,   0.62 ],
      [ `portal`, 0.74 ],
      [ `cube`,   0.9 ],
    ),
    walkers: [
      { sheet, startX:0.25, walkRange:[ 0, 1 ], speed:6 },
      { sheet, startX:0.75, walkRange:[ 0, 1 ], speed:5, phase:2 },
    ],
    ground: rollingGround(),
    scatter: [
      [ `cube`, 14, { twinkle:true } ],
      [ `cube`, 4, { scale:2 } ],
      [ `portal`, 2, { palette:{ p:`#4aa8ff`, v:`#b07ce8` } } ],
    ],
  },
}

export default kubixii
