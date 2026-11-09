import { createTranslator } from "@fet/translation"
import { createPuffs as puffs, createRollingGround as rollingGround } from "@fet/pixelWorld"
import { createStandInSheet } from "../standIn"
import { createProps as props } from "../props"
import translation from "./_translation"
import type { Character } from "../types"

const t = createTranslator( translation )

/** A stand-in until its sprite sheet is drawn */
const sheet = createStandInSheet({
  width: 36,
  height: 33,
  body: { shape:`round`, x:15, y:20, rx:9, ry:10 },
  palette: { o:`#3a3a48`, a:`#f2a6c0`, l:`#ffffff`, b:`#e8ecf4`, s:`#b8bfcc`, n:`#ffffff`, w:`#2a2a3a`, k:`#1a1a2a`, p:`#f05a8a` },
  parts: [
    {
      type: `map`,
      x: 7,
      y: 4,
      rows: [
        `b....`,
        `bb...`,
        `bab..`,
        `baab.`,
        `baaab`,
        `bbbbb`,
      ],
    },
    {
      type: `map`,
      x: 19,
      y: 4,
      rows: [
        `....b`,
        `...bb`,
        `..bab`,
        `.baab`,
        `baaab`,
        `bbbbb`,
      ],
    },
    { type:`ellipse`, x:28, y:23, rx:5, ry:4, key:`b` },
    { type:`ellipse`, x:32, y:21, rx:2, ry:2, key:`n` },
    { type:`ellipse`, x:18, y:23, rx:4, ry:2, key:`n` },
    {
      type: `map`,
      x: 11,
      y: 26,
      rows: [
        `p.p`,
        `ppp`,
        `.p.`,
      ],
    },
  ],
  marks: [ [ 21, 22, `k` ], [ 22, 22, `k` ] ],
  eyes: { y:18, gap:4, style:`narrow` },
})

const heartofmoe:Character = {
  name: `Heartofmoe`,
  note: () => t( `note` ),
  sheet,
  world: {
    base: `#121a24`,
    glow: `#f05a8a`,
    terrain: puffs(),
    colors: {
      farHills: `#22303f`,
      nearHills: `#1a2633`,
      nearRim: `#c9d3ea`,
      ground: `#1a2633`,
      groundRim: `#e8eef6`,
      pebble: `#f05a8a`,
    },
    props: props(
      // In the sky
      [ `snowflake`,   0.08, { y:0.3, twinkle:true } ],
      [ `snowflake`,   0.24, { y:0.6, twinkle:true } ],
      [ `snowflake`,   0.44, { y:0.16, twinkle:true } ],
      [ `snowflake`,   0.62, { y:0.7, twinkle:true } ],
      [ `snowflake`,   0.8,  { y:0.4, twinkle:true } ],
      [ `snowflake`,   0.95, { y:0.6, twinkle:true } ],

      // Far away, behind the near hills
      [ `birch`,       0.22, { back:true, scale:5, far:0.45 } ],
      [ `birch`,       0.3,  { back:true, scale:4, far:0.55 } ],
      [ `birch`,       0.76, { back:true, scale:6, far:0.4 } ],

      // On the ground
      [ `birch`,       0.04 ],
      [ `heartFlower`, 0.1 ],
      [ `pine`,        0.14 ],
      [ `birch`,       0.34 ],
      [ `heartFlower`, 0.42 ],
      [ `birch`,       0.56 ],
      [ `heartFlower`, 0.62 ],
      [ `pine`,        0.7 ],
      [ `birch`,       0.88 ],
      [ `heartFlower`, 0.94 ],
    ),
    walkers: [
      { sheet, startX:0.24, walkRange:[ 0, 1 ], speed:8 },
      { sheet, startX:0.8, walkRange:[ 0, 1 ], speed:6, phase:2 },
    ],
    ground: rollingGround(),
    scatter: [
      [ `snowflake`, 22, { twinkle:true } ],
      [ `heartFlower`, 3 ],
    ],
  },
}

export default heartofmoe
