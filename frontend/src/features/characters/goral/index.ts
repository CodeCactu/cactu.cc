import { createTranslator } from "@fet/translation"
import { createPeaks as peaks, createRollingGround as rollingGround, snowSpark } from "@fet/pixelWorld"
import { createStandInSheet } from "../standIn"
import { createProps as props } from "../props"
import translation from "./_translation"
import type { Character } from "../types"

const t = createTranslator( translation )

/** A stand-in until its sprite sheet is drawn */
const sheet = createStandInSheet({
  width: 32,
  height: 30,
  body: { shape:`rock`, x:16, y:17, rx:12, ry:10 },
  palette: { o:`#1c2028`, l:`#b3bfcc`, b:`#7d8a99`, s:`#56616f`, n:`#f4f7fb`, a:`#cf7638`, w:`#f4f7fb`, k:`#1c2028` },
  parts: [ { type:`ellipse`, x:15, y:9, rx:8, ry:3, key:`n` } ],
  marks: [ [ 8, 20, `a` ], [ 9, 20, `a` ], [ 22, 22, `a` ], [ 23, 22, `a` ], [ 18, 24, `a` ], [ 12, 24, `a` ] ],
  eyes: { y:15, gap:5 },
  mouth: { y:21, type:`line`, width:4 },
})

const goral:Character = {
  name: `Tomangelo`,
  note: () => t( `note` ),
  sheet,
  world: {
    base: `#141a25`,
    glow: `#a9bdd8`,
    terrain: peaks({ snow:`#c9d3ea` }),
    colors: {
      farHills: `#262d42`,
      nearHills: `#1b2131`,
      ground: `#1b2131`,
      groundRim: `#3a4560`,
      pebble: `#cf7638`,
    },
    props: props(
      // In the sky
      [ `crescent`, 0.9,  { y:0.16, scale:3 } ],

      // Far away, behind the near hills
      [ `mine`,     0.36, { back:true, scale:3, far:0.4 } ],
      [ `pine`,     0.2,  { back:true, scale:3, far:0.55 } ],
      [ `pine`,     0.24, { back:true, scale:2, far:0.55 } ],
      [ `pine`,     0.64, { back:true, scale:3, far:0.55 } ],
      [ `pine`,     0.69, { back:true, scale:4, far:0.55 } ],

      // On the ground
      [ `pine`,     0.02 ],
      [ `pine`,     0.05 ],
      [ `mine`,     0.09 ],
      [ `cart`,     0.15 ],
      [ `ore`,      0.21 ],
      [ `pine`,     0.28 ],
      [ `anvil`,    0.34 ],
      [ `pine`,     0.4 ],
      [ `ore`,      0.5 ],
      [ `pine`,     0.58 ],
      [ `cart`,     0.66 ],
      [ `ore`,      0.74 ],
      [ `mine`,     0.8 ],
      [ `pine`,     0.88 ],
      [ `pine`,     0.91 ],
      [ `pine`,     0.96 ],
    ),
    walkers: [
      { sheet, startX:0.14, walkRange:[ 0, 1 ], speed:5 },
      { sheet, startX:0.82, walkRange:[ 0, 1 ], speed:4, phase:2 },
    ],
    ground: rollingGround(),
    scatter: [
      [ `bird`, 6 ],
      [ `snowflake`, 12, { twinkle:true } ],
    ],
    skyArt: { aurora:[ `#7ee0c0`, `#a9bdd8` ], body:{ x:0.2, y:0.16, radius:10, color:`#f2f5ff` } },
    trailSpark: { kind:snowSpark, color:`#f7f9fc` },
  },
}

export default goral
