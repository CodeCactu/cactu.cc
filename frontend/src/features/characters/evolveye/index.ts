import { createTranslator } from "@fet/translation"
import { createPuffs as puffs } from "@fet/pixelWorld"
import { createProps as props } from "../props"
import sheetImage from "./spritesheet.png"
import portrait from "./idle_right.png"
import translation from "./_translation"
import type { Character } from "../types"

const t = createTranslator( translation )

const sheet = { width:35, height:35, source:sheetImage.src }

const evolveye:Character = {
  name: `Evolveye`,
  note: () => t( `note` ),
  sheet,
  portrait: portrait.src,
  world: {
    base: `#16152c`,
    glow: `#5b8ff0`,
    terrain: puffs(),
    driftingClouds: 7,
    colors: {
      farHills: `#24213f`,
      nearHills: `#2e2b52`,
      nearRim: `#4a457c`,
      ground: `#2e2b52`,
      groundRim: `#4a457c`,
      pebble: `#3a3768`,
      cloud: `#2a2747`,
      cloudShade: `#221f3c`,
    },
    props: props(
      // In the sky
      [ `moon`,         0.13, { y:0.06, scale:3 } ],
      [ `islet`,        0.22, { y:0.3, scale:2 } ],
      [ `islet`,        0.86, { y:0.12, scale:2 } ],
      [ `islet`,        0.06, { y:0.52 } ],
      [ `wisp`,         0.2,  { y:0.42, twinkle:true } ],
      [ `wisp`,         0.42, { y:0.12, twinkle:true } ],
      [ `wisp`,         0.7,  { y:0.3, twinkle:true } ],
      [ `wisp`,         0.94, { y:0.16, twinkle:true } ],
      [ `wisp`,         0.55, { y:0.68, twinkle:true } ],

      // Far away, behind the near hills
      [ `column`,       0.33, { back:true, scale:3, far:0.55 } ],
      [ `column`,       0.7,  { back:true, scale:2, far:0.55 } ],

      // On the ground
      [ `column`,       0.08 ],
      [ `brokenColumn`, 0.11 ],
      [ `cloudlet`,     0.24 ],
      [ `column`,       0.46 ],
      [ `cloudlet`,     0.62 ],
      [ `brokenColumn`, 0.78 ],
      [ `column`,       0.92 ],
    ),
    walkers: [
      { sheet, startX:0.06, isFloating:true, altitude:0.62, walkRange:[ 0.02, 0.3 ], speed:3 },
      { sheet, startX:0.84, isFloating:true, altitude:0.7, walkRange:[ 0.66, 0.96 ], speed:4, phase:2 },
      { sheet, startX:0.9, isFloating:true, altitude:0.25, phase:4 },
      { sheet, startX:0.6, isFloating:true, altitude:0.12, walkRange:[ 0.02, 0.98 ], speed:6, phase:1 },
    ],
    ground: null,
    scatter: [
      [ `wisp`, 12, { twinkle:true } ],
      [ `islet`, 5 ],
      [ `islet`, 2, { scale:2 } ],
      [ `cloudlet`, 8 ],
      [ `column`, 3 ],
    ],
    skyArt: { aurora:[ `#5b8ff0`, `#b07ce8` ] },
  },
}

export default evolveye
