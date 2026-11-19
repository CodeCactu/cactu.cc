import { shuffle } from "@lib/core/functions"
import { loadSkin } from "./skin"
import type { WorldCharacter } from "@fet/pixelWorld"
import type { Head } from "./catalog"

type FigurePart = {
  base: [x:number, y:number]
  overlay: [x:number, y:number]
  size: [width:number, height:number]
  at: [x:number, y:number]
}

/** In skin pixels: the head, the body, the right and left arm, the right and left leg */
const FIGURE_PARTS:FigurePart[] = [
  { base:[ 8, 8 ],   overlay:[ 40, 8 ],  size:[ 8, 8 ],  at:[ 4, 0 ] },
  { base:[ 20, 20 ], overlay:[ 20, 36 ], size:[ 8, 12 ], at:[ 4, 8 ] },
  { base:[ 44, 20 ], overlay:[ 44, 36 ], size:[ 4, 12 ], at:[ 0, 8 ] },
  { base:[ 36, 52 ], overlay:[ 52, 52 ], size:[ 4, 12 ], at:[ 12, 8 ] },
  { base:[ 4, 20 ],  overlay:[ 4, 36 ],  size:[ 4, 12 ], at:[ 4, 20 ] },
  { base:[ 20, 52 ], overlay:[ 4, 52 ],  size:[ 4, 12 ], at:[ 8, 20 ] },
]

const FIGURE_WIDTH = 16
const FIGURE_HEIGHT = 32

/** On these frames of the idle rows the figure rises by a pixel */
const BREATH = [ 0, 0, 0, 0, 0, 1, 1, 0 ]

/** `startX` is a share of the band's visible part; a head whose skin fails to load is left out */
export async function createMannequins( heads:Head[], count:number, onPick:(head:Head) => void ) {
  const picked = shuffle( heads ).slice( 0, count )
  const skins = await Promise.all( picked.map( head => loadSkin( head.texture ).catch( () => null ) ) )

  return picked.flatMap( (head, index): WorldCharacter[] => {
    const skin = skins[ index ]
    if (!skin) return []

    const sheet = { width:FIGURE_WIDTH, height:FIGURE_HEIGHT + 1, source:drawMannequinSheet( skin ) }
    const startX = (index + 0.2 + Math.random() * 0.6) / picked.length

    return [ { sheet, startX, phase:Math.random() * 6, label:`${head.name} (#${head.id})`, onPick:() => onPick( head ) } ]
  } )
}

function drawMannequinSheet( skin:HTMLCanvasElement ) {
  const canvas = document.createElement( `canvas` )
  const ctx = canvas.getContext( `2d` )!
  const frameHeight = FIGURE_HEIGHT + 1

  canvas.width = (FIGURE_WIDTH + 1) * 8
  canvas.height = (frameHeight + 1) * 4

  for (let row = 0;  row < 4;  row++) for (let column = 0;  column < 8;  column++) {
    const lift = row < 2 ? BREATH[ column ]! : 0
    drawFigure( ctx, skin, column * (FIGURE_WIDTH + 1), row * (frameHeight + 1) + 1 - lift )
  }

  return canvas
}

function drawFigure( ctx:CanvasRenderingContext2D, skin:HTMLCanvasElement, left:number, top:number ) {
  for (const layer of [ `base`, `overlay` ] as const) for (const part of FIGURE_PARTS) {
    const [ x, y ] = part[ layer ]
    const [ width, height ] = part.size

    ctx.drawImage( skin, x, y, width, height, left + part.at[ 0 ], top + part.at[ 1 ], width, height )
  }
}
