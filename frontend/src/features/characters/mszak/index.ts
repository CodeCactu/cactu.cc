import { createTranslator } from "@fet/translation"
import { createPuffs as puffs, createRollingGround as rollingGround, fireflySpark } from "@fet/pixelWorld"
import { createStandInSheet } from "../standIn"
import { createProps as props } from "../props"
import translation from "./_translation"
import type { Character } from "../types"

const t = createTranslator( translation )

/** A stand-in until its sprite sheet is drawn */
const sheet = createStandInSheet({
  width: 32,
  height: 30,
  body: { shape:`round`, x:16, y:18, rx:12, ry:9 },
  palette: { o:`#24331c`, l:`#98cf6c`, b:`#69a948`, s:`#467d31`, m:`#4f8a36`, p:`#a46ad8`, y:`#f2d6ff`, w:`#ffffff`, k:`#24331c` },
  parts: [
    { type:`ellipse`, x:9, y:10, rx:4, ry:2, key:`m` },
    { type:`ellipse`, x:16, y:9, rx:4, ry:2, key:`m` },
    { type:`ellipse`, x:23, y:10, rx:4, ry:2, key:`m` },
    {
      type: `map`,
      x: 6,
      y: 3,
      rows: [
        `.p.......p......`,
        `pyp.....pyp...p.`,
        `.p.......p...pyp`,
        `.m.......m....p.`,
        `.m.......m....m.`,
      ],
    },
  ],
  eyes: { y:17, gap:5 },
  mouth: { y:22, type:`smile`, width:4 },
})

const mszak:Character = {
  name: `Mechutea`,
  note: () => t( `note` ),
  sheet,
  world: {
    base: `#151b1a`,
    glow: `#b07ce8`,
    terrain: puffs(),
    colors: {
      farHills: `#1d2b22`,
      nearHills: `#18241c`,
      nearRim: `#2f5a2a`,
      ground: `#18241c`,
      groundRim: `#3f6b38`,
      pebble: `#a46ad8`,
    },
    props: props(
      // In the sky
      [ `firefly`,  0.08, { y:0.5, twinkle:true } ],
      [ `firefly`,  0.18, { y:0.7, twinkle:true } ],
      [ `firefly`,  0.33, { y:0.3, twinkle:true } ],
      [ `firefly`,  0.47, { y:0.78, twinkle:true } ],
      [ `firefly`,  0.62, { y:0.62, twinkle:true } ],
      [ `firefly`,  0.74, { y:0.42, twinkle:true } ],
      [ `firefly`,  0.88, { y:0.7, twinkle:true } ],
      [ `firefly`,  0.95, { y:0.24, twinkle:true } ],
      [ `firefly`,  0.26, { y:0.86, twinkle:true } ],

      // Far away, behind the near hills
      [ `mushroom`, 0.14, { back:true, scale:5, far:0.45 } ],
      [ `mushroom`, 0.24, { back:true, scale:3, far:0.55 } ],
      [ `mushroom`, 0.78, { back:true, scale:4, far:0.5 } ],
      [ `fern`,     0.55, { back:true, scale:4, far:0.55 } ],

      // On the ground
      [ `flowers`,  0.03 ],
      [ `mushroom`, 0.09 ],
      [ `fern`,     0.12 ],
      [ `mossRock`, 0.17 ],
      [ `log`,      0.23 ],
      [ `flowers`,  0.3 ],
      [ `mushroom`, 0.36 ],
      [ `fern`,     0.43 ],
      [ `flowers`,  0.52 ],
      [ `log`,      0.6 ],
      [ `mushroom`, 0.67 ],
      [ `flowers`,  0.71 ],
      [ `fern`,     0.77 ],
      [ `mossRock`, 0.82 ],
      [ `mushroom`, 0.88 ],
      [ `flowers`,  0.93 ],
    ),
    walkers: [
      { sheet, startX:0.1, walkRange:[ 0, 1 ], speed:3 },
      { sheet, startX:0.38, walkRange:[ 0, 1 ], speed:4, phase:1.5 },
      { sheet, startX:0.86, walkRange:[ 0, 1 ], speed:3, phase:3 },
    ],
    ground: rollingGround(),
    scatter: [
      [ `firefly`, 22, { twinkle:true } ],
      [ `flowers`, 3 ],
    ],
    skyArt: { aurora:[ `#b07ce8`, `#7ee08a` ] },
    trailSpark: { kind:fireflySpark, color:`#e8f78a` },
  },
}

export default mszak
