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
  height: 28,
  body: { shape:`blob`, x:15, y:16, rx:12, ry:10 },
  feet: false,
  palette: { o:`#3a1842`, l:`#f2aef0`, b:`#d36ad3`, s:`#9c42aa`, w:`#ffffff`, k:`#3a1842` },
  parts: [
    { type:`rect`, x:7, y:25, w:2, h:2, key:`s` },
    { type:`rect`, x:21, y:25, w:2, h:1, key:`s` },
  ],
  marks: [ [ 9, 10, `l` ], [ 10, 10, `l` ], [ 9, 11, `l` ] ],
  eyes: { y:15, gap:5 },
  mouth: { y:20, type:`smile`, width:4 },
})

const glutek:Character = {
  name: `Somka`,
  note: () => t( `note` ),
  sheet,
  world: {
    base: `#1f1428`,
    glow: `#e07aee`,
    terrain: puffs(),
    colors: {
      farHills: `#2c1c3a`,
      nearHills: `#22162e`,
      nearRim: `#4a2a5c`,
      ground: `#22162e`,
      groundRim: `#6a3a7c`,
      pebble: `#c88ad8`,
    },
    props: props(
      // In the sky
      [ `bubble`,      0.5,  { y:0.1, scale:3, twinkle:true } ],
      [ `bubble`,      0.84, { y:0.36, scale:2, twinkle:true } ],
      [ `bubble`,      0.1,  { y:0.36, twinkle:true } ],
      [ `bubble`,      0.24, { y:0.6, twinkle:true } ],
      [ `bubble`,      0.4,  { y:0.2, twinkle:true } ],
      [ `bubble`,      0.58, { y:0.74, twinkle:true } ],
      [ `bubble`,      0.76, { y:0.5, twinkle:true } ],
      [ `bubble`,      0.92, { y:0.28, twinkle:true } ],

      // Far away, behind the near hills
      [ `slimePillar`, 0.18, { back:true, scale:5, far:0.45 } ],
      [ `slimePillar`, 0.3,  { back:true, scale:3, far:0.55 } ],
      [ `slimePillar`, 0.74, { back:true, scale:4, far:0.5 } ],

      // On the ground
      [ `slime`,       0.04 ],
      [ `slimePillar`, 0.1 ],
      [ `blob`,        0.15 ],
      [ `gooJar`,      0.2 ],
      [ `slime`,       0.27 ],
      [ `slimePillar`, 0.34 ],
      [ `blob`,        0.42 ],
      [ `slime`,       0.5 ],
      [ `gooJar`,      0.58 ],
      [ `blob`,        0.64 ],
      [ `slime`,       0.72 ],
      [ `slimePillar`, 0.8 ],
      [ `gooJar`,      0.86 ],
      [ `slime`,       0.92 ],
    ),
    walkers: [
      { sheet, startX:0.14, walkRange:[ 0, 1 ], speed:4 },
      { sheet, startX:0.4, walkRange:[ 0, 1 ], speed:3, phase:1 },
      { sheet, startX:0.8, walkRange:[ 0, 1 ], speed:5, phase:2.5 },
    ],
    ground: rollingGround(),
    scatter: [
      [ `bubble`, 14, { twinkle:true } ],
      [ `bubble`, 4, { scale:2 } ],
      [ `blob`, 3 ],
    ],
  },
}

export default glutek
