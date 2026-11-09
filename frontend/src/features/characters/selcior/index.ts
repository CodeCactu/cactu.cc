import { createTranslator } from "@fet/translation"
import { createMesa as mesa, createFlatGround as flatGround } from "@fet/pixelWorld"
import { createStandInSheet } from "../standIn"
import { createProps as props } from "../props"
import { liftAllToFloor, LIGHTNESS_FLOOR } from "../lightness"
import translation from "./_translation"
import type { Character } from "../types"

const t = createTranslator( translation )

/** A stand-in until its sprite sheet is drawn */
const sheet = createStandInSheet({
  width: 30,
  height: 30,
  body: { shape:`block`, x:15, y:17, rx:12, ry:9 },
  palette: { o:`#3a2a08`, l:`#ffe68a`, b:`#f2c94a`, s:`#c09a2a`, w:`#ffffff`, k:`#3a2a08` },
  parts: [
    { type:`rect`, x:12, y:4, w:6, h:5, key:`b` },
    { type:`rect`, x:12, y:4, w:6, h:1, key:`l` },
  ],
  marks: [ [ 5, 10, `l` ], [ 24, 10, `l` ], [ 15, 9, `s` ], [ 15, 10, `s` ] ],
  eyes: { y:15, gap:5, style:`square` },
  mouth: { y:21, type:`line`, width:6 },
})

const selcior:Character = {
  name: `Selcior`,
  note: () => t( `note` ),
  sheet,
  world: {
    base: `#1a1708`,
    glow: `#f2c94a`,
    terrain: mesa({ bands:liftAllToFloor( [ `#2a2510`, `#332d14`, `#24200c`, `#3a3218` ], LIGHTNESS_FLOOR.far ) }),
    colors: {
      farHills: `#2a2510`,
      nearHills: `#1f1c0a`,
      ground: `#1f1c0a`,
      groundRim: `#c09a2a`,
      pebble: `#3a3218`,
    },
    props: props(
      // In the sky
      [ `cube`,       0.16, { y:0.3, scale:2, palette:{ c:`#f2c94a`, d:`#c09a2a` } } ],
      [ `cube`,       0.66, { y:0.18, scale:3, palette:{ c:`#f2c94a`, d:`#c09a2a` } } ],

      // Far away, behind the near hills
      [ `blockTower`, 0.28, { back:true, scale:6, far:0.35 } ],
      [ `blockTower`, 0.34, { back:true, scale:4, far:0.45 } ],
      [ `blockTower`, 0.8,  { back:true, scale:7, far:0.3 } ],

      // On the ground
      [ `crate`,      0.04 ],
      [ `stairs`,     0.1 ],
      [ `blockTower`, 0.16 ],
      [ `crate`,      0.22 ],
      [ `crate`,      0.24 ],
      [ `stairs`,     0.42 ],
      [ `crate`,      0.52 ],
      [ `blockTower`, 0.62 ],
      [ `crate`,      0.72 ],
      [ `stairs`,     0.86 ],
      [ `crate`,      0.94 ],
    ),
    walkers: [
      { sheet, startX:0.2, walkRange:[ 0, 1 ], speed:4 },
      { sheet, startX:0.76, walkRange:[ 0, 1 ], speed:5, phase:2 },
    ],
    ground: flatGround(),
    scatter: [
      [ `cube`, 12, { palette:{ c:`#f2c94a`, d:`#c09a2a` } } ],
      [ `crate`, 3 ],
      [ `cube`, 3, { scale:2, palette:{ c:`#f2c94a`, d:`#c09a2a` } } ],
    ],
  },
}

export default selcior
