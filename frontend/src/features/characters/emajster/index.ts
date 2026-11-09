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
  palette: { o:`#10283a`, g:`#5da234`, y:`#ffe14a`, l:`#9ad0f0`, b:`#5aa0d8`, s:`#3a70a8`, w:`#ffffff`, k:`#10283a` },
  parts: [
    {
      type: `map`,
      x: 12,
      y: 3,
      rows: [
        `gg...gg`,
        `ggg.ggg`,
        `.gg.gg.`,
        `...g...`,
        `...g...`,
        `...g...`,
        `...g...`,
        `...g...`,
        `...g...`,
      ],
    },
    {
      type: `map`,
      x: 18,
      y: 22,
      rows: [
        `..y`,
        `.yy`,
        `yyy`,
        `yy.`,
        `y..`,
      ],
    },
  ],
  eyes: { y:19, gap:5 },
  mouth: { y:24, type:`smile`, width:4, x:12 },
})

const emajster:Character = {
  name: `EMajster`,
  note: () => t( `note` ),
  sheet,
  world: {
    base: `#0f1a22`,
    glow: `#5ac8f0`,
    terrain: puffs(),
    colors: {
      farHills: `#16303a`,
      nearHills: `#12262e`,
      nearRim: `#2f6a4a`,
      ground: `#12262e`,
      groundRim: `#4f8a36`,
      pebble: `#5ac8f0`,
    },
    props: props(
      // In the sky
      [ `bolt`,      0.2,  { y:0.2, scale:2, twinkle:true } ],
      [ `bolt`,      0.76, { y:0.12, scale:3, twinkle:true } ],

      // Far away, behind the near hills
      [ `powerPole`, 0.3,  { back:true, scale:5, far:0.4 } ],
      [ `powerPole`, 0.66, { back:true, scale:5, far:0.4 } ],

      // On the ground
      [ `tallGrass`, 0.03 ],
      [ `aquarium`,  0.08 ],
      [ `fern`,      0.15 ],
      [ `tallGrass`, 0.2 ],
      [ `powerPole`, 0.26 ],
      [ `tallGrass`, 0.38 ],
      [ `aquarium`,  0.48 ],
      [ `fern`,      0.56 ],
      [ `tallGrass`, 0.62 ],
      [ `powerPole`, 0.72 ],
      [ `aquarium`,  0.84 ],
      [ `tallGrass`, 0.94 ],
    ),
    walkers: [
      { sheet, startX:0.2, walkRange:[ 0, 1 ], speed:4 },
      { sheet, startX:0.8, walkRange:[ 0, 1 ], speed:5, phase:2 },
    ],
    ground: rollingGround(),
    scatter: [
      [ `bolt`, 8, { twinkle:true } ],
      [ `bird`, 5 ],
    ],
  },
}

export default emajster
