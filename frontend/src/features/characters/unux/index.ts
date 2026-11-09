import { createTranslator } from "@fet/translation"
import { createPeaks as peaks, createRollingGround as rollingGround, emberSpark } from "@fet/pixelWorld"
import { createStandInSheet } from "../standIn"
import { createProps as props } from "../props"
import translation from "./_translation"
import type { Character } from "../types"

const t = createTranslator( translation )

/** A stand-in until its sprite sheet is drawn */
const sheet = createStandInSheet({
  width: 34,
  height: 32,
  body: { shape:`round`, x:17, y:19, rx:11, ry:10 },
  palette: { o:`#1a0606`, h:`#2a0a0a`, l:`#c84a3a`, b:`#8a1f1f`, s:`#5a1010`, w:`#ffcc33`, k:`#1a0606`, t:`#ffffff` },
  parts: [
    {
      type: `map`,
      x: 4,
      y: 2,
      rows: [
        `h.....`,
        `hh....`,
        `hh....`,
        `.hh...`,
        `.hhh..`,
        `..hhh.`,
        `...hhh`,
        `....hh`,
      ],
    },
    {
      type: `map`,
      x: 24,
      y: 2,
      rows: [
        `.....h`,
        `....hh`,
        `....hh`,
        `...hh.`,
        `..hhh.`,
        `.hhh..`,
        `hhh...`,
        `hh....`,
      ],
    },
    {
      type: `map`,
      x: 2,
      y: 22,
      rows: [
        `s...`,
        `ss..`,
        `.sss`,
        `..ss`,
      ],
    },
  ],
  eyes: { y:17, gap:5, style:`glow` },
  mouth: { y:23, type:`fangs`, width:6 },
})

const unux:Character = {
  name: `Unux`,
  note: () => t( `note` ),
  sheet,
  world: {
    base: `#240a0a`,
    glow: `#ff5a2a`,
    terrain: peaks({ snow:`#ff7a3a` }),
    colors: {
      farHills: `#3a1010`,
      nearHills: `#2a0a0a`,
      ground: `#2a0a0a`,
      groundRim: `#e0502a`,
      pebble: `#ffcc33`,
    },
    props: props(
      // In the sky
      [ `ember`,    0.12, { y:0.4, twinkle:true } ],
      [ `ember`,    0.3,  { y:0.62, twinkle:true } ],
      [ `ember`,    0.52, { y:0.3, twinkle:true } ],
      [ `ember`,    0.7,  { y:0.7, twinkle:true } ],
      [ `ember`,    0.9,  { y:0.2, twinkle:true } ],

      // Far away, behind the near hills
      [ `spike`,    0.32, { back:true, scale:7, far:0.2 } ],
      [ `spike`,    0.38, { back:true, scale:4, far:0.2 } ],
      [ `spike`,    0.8,  { back:true, scale:6, far:0.2 } ],

      // On the ground
      [ `lavaPool`, 0.04 ],
      [ `spike`,    0.12 ],
      [ `flame`,    0.18, { twinkle:true } ],
      [ `lavaPool`, 0.26 ],
      [ `spike`,    0.44 ],
      [ `flame`,    0.5 ],
      [ `lavaPool`, 0.6 ],
      [ `flame`,    0.7,  { twinkle:true } ],
      [ `spike`,    0.86 ],
      [ `lavaPool`, 0.92 ],
    ),
    walkers: [
      { sheet, startX:0.22, walkRange:[ 0, 1 ], speed:3 },
      { sheet, startX:0.78, walkRange:[ 0, 1 ], speed:4, phase:2 },
    ],
    ground: rollingGround(),
    scatter: [
      [ `ember`, 24, { twinkle:true } ],
      [ `flame`, 4, { twinkle:true } ],
    ],
    skyArt: { aurora:[ `#ff6a3d`, `#ffb03b` ] },
    trailSpark: { kind:emberSpark, color:`#ff8a3d` },
  },
}

export default unux
