import { createTranslator } from "@fet/translation"
import { createDunes as dunes, createRollingGround as rollingGround, emberSpark } from "@fet/pixelWorld"
import { createProps as props } from "../props"
import sheetImage from "./spritesheet.png"
import portrait from "./idle_right.png"
import translation from "./_translation"
import type { Character } from "../types"

const t = createTranslator( translation )

const sheet = { width:31, height:29, source:sheetImage.src }

const ranfisz:Character = {
  name: `Ranfisz`,
  note: () => t( `note` ),
  sheet,
  portrait: portrait.src,
  world: {
    base: `#211819`,
    glow: `#f0a64a`,
    terrain: dunes(),
    colors: {
      farHills: `#3a2b2a`,
      nearHills: `#4a3630`,
      ground: `#4a3630`,
      groundRim: `#7a5a40`,
      pebble: `#5a4234`,
    },
    cacti: [
      { x:0.03, size:2 },
      { x:0.1, size:0 },
      { x:0.36, size:1 },
      { x:0.66, size:0 },
      { x:0.86, size:1 },
      { x:0.97, size:2 },
    ],
    props: props(
      // In the sky
      [ `desertMoon`, 0.86, { y:0.16, scale:3 } ],

      // Far away, behind the near hills
      [ `saguaro`,    0.12, { back:true, scale:4, far:0.5 } ],
      [ `saguaro`,    0.31, { back:true, scale:3, far:0.6 } ],
      [ `saguaro`,    0.74, { back:true, scale:5, far:0.45 } ],

      // On the ground
      [ `pot`,        0.06 ],
      [ `barrel`,     0.15 ],
      [ `skull`,      0.19 ],
      [ `agave`,      0.25 ],
      [ `rock`,       0.31 ],
      [ `pot`,        0.41 ],
      [ `tumbleweed`, 0.48 ],
      [ `barrel`,     0.56 ],
      [ `rock`,       0.61 ],
      [ `agave`,      0.7 ],
      [ `pot`,        0.76 ],
      [ `skull`,      0.8 ],
      [ `barrel`,     0.91 ],
    ),
    walkers: [
      { sheet, startX:0.15, walkRange:[ 0, 1 ] },
      { sheet, startX:0.86, walkRange:[ 0, 1 ], phase:2.5 },
      { sheet, startX:0.7, walkRange:[ 0, 1 ], phase:4, speed:12 },
    ],
    ground: rollingGround(),
    scatter: [
      [ `bird`, 5 ],
      [ `tumbleweed`, 3 ],
      [ `spark`, 6, { twinkle:true, palette:{ c:`#f6d9a0` } } ],
    ],
    skyArt: { body:{ x:0.74, y:0.42, radius:30, color:`#f6b04e`, rim:`#e0603a` }, aurora:[ `#f0a64a`, `#e0603a` ] },
    trailSpark: { kind:emberSpark, color:`#ffb04a` },
  },
}

export default ranfisz
