import { createTranslator } from "@fet/translation"
import { createPeaks as peaks, createRollingGround as rollingGround } from "@fet/pixelWorld"
import { createStandInSheet } from "../standIn"
import { createProps as props } from "../props"
import goral from "../goral"
import translation from "./_translation"
import type { Character } from "../types"

const t = createTranslator( translation )

/** A stand-in until its sprite sheet is drawn */
const sheet = createStandInSheet({
  width: 32,
  height: 31,
  body: { shape:`rock`, x:16, y:18, rx:12, ry:10 },
  palette: { o:`#241a12`, a:`#8a94a8`, l:`#b08a5a`, b:`#8a6a4a`, s:`#5a4230`, m:`#4f8a36`, w:`#ffffff`, k:`#241a12` },
  parts: [
    { type:`ellipse`, x:9, y:8, rx:3, ry:2, key:`a` },
    { type:`ellipse`, x:16, y:6, rx:3, ry:3, key:`a` },
    { type:`ellipse`, x:23, y:8, rx:3, ry:2, key:`a` },
    {
      type: `map`,
      x: 20,
      y: 20,
      rows: [
        `s.`,
        `.s`,
        `s.`,
        `.s`,
      ],
    },
  ],
  marks: [ [ 7, 14, `m` ], [ 8, 13, `m` ], [ 24, 25, `m` ], [ 25, 25, `m` ] ],
  eyes: { y:16, gap:5, style:`grumpy` },
  mouth: { y:23, type:`line`, width:5 },
})

const svebran:Character = {
  name: `Svebran`,
  note: () => t( `note` ),
  sheet,
  world: {
    base: `#18161c`,
    glow: `#c9a27a`,
    terrain: peaks({ snow:`#b8a890` }),
    colors: {
      farHills: `#2a2630`,
      nearHills: `#201c24`,
      ground: `#201c24`,
      groundRim: `#6b5a48`,
      pebble: `#8a7a62`,
    },
    props: props(
      // In the sky
      [ `crescent`,    0.12, { y:0.14, scale:3 } ],

      // Far away, behind the near hills
      [ `stonePillar`, 0.3,  { back:true, scale:6, far:0.4 } ],
      [ `stonePillar`, 0.36, { back:true, scale:4, far:0.5 } ],
      [ `stonePillar`, 0.78, { back:true, scale:7, far:0.35 } ],

      // On the ground
      [ `boulder`,     0.04 ],
      [ `pine`,        0.1 ],
      [ `stonePillar`, 0.16 ],
      [ `boulder`,     0.22 ],
      [ `rock`,        0.42 ],
      [ `pine`,        0.5 ],
      [ `boulder`,     0.58 ],
      [ `stonePillar`, 0.66 ],
      [ `pine`,        0.86 ],
      [ `boulder`,     0.94 ],
    ),
    walkers: [
      { sheet, startX:0.2, walkRange:[ 0, 1 ], speed:4 },
      { sheet:goral.sheet, startX:0.55, walkRange:[ 0, 1 ], speed:5, phase:2 },
      { sheet, startX:0.85, walkRange:[ 0, 1 ], speed:3, phase:1 },
    ],
    ground: rollingGround(),
    scatter: [
      [ `boulder`, 6 ],
      [ `rock`, 5 ],
      [ `boulder`, 2, { scale:2 } ],
    ],
  },
}

export default svebran
