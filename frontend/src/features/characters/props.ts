import { mix } from "@lib/color"
import type { PixelMap, Prop } from "@fet/pixelWorld"

/**
 * A prop in a character's world; `far` (0 to 1) darkens it into the world's night, as far away things lose their details
 */
export type CharacterProp = Prop & { far?: number }

/** [ name, x, options ]: a prop standing at x; options can hang it in the sky ({ y }), make it twinkle, scale it, put it far back, fade it or recolour it */
type PlacedProp = [name:PropName, x:number, options?:Partial<CharacterProp>]

/** A lab flask */
const FLASK_ROWS = [
  `..ooo..`,
  `..owo..`,
  `..owo..`,
  `.oowoo.`,
  `owwwwwo`,
  `oaaaaao`,
  `oaaaaao`,
  `.ooooo.`,
]

/** Small things standing on the ground of a world, or hanging in its sky */
export const PROPS = {
  // Evolveye: the sky, with souls, floating islets and the ruins of a cloud temple
  moon: {
    rows: [
      `..mmmm..`,
      `.mmmmsm.`,
      `mmmmmmmm`,
      `mmsmmmmm`,
      `mmmmmmsm`,
      `mmmmmmmm`,
      `.mmsmmm.`,
      `..mmmm..`,
    ],
    palette: { m:`#f3efd8`, s:`#cfc8a8` },
  },
  islet: {
    rows: [
      `..gggggg....`,
      `.gggggggggg.`,
      `dddddddddddd`,
      `.dddsddddsd.`,
      `..dddddddd..`,
      `...dddddd...`,
      `.....dd.....`,
    ],
    palette: { g:`#4f7fb0`, d:`#2e2b52`, s:`#4a457c` },
  },
  wisp: {
    rows: [
      `..w..`,
      `.wvw.`,
      `.wvw.`,
      `wvvvw`,
      `.www.`,
    ],
    palette: { w:`#7aa6f0`, v:`#e8f2ff` },
  },
  column: {
    rows: [
      `.cc..`,
      `ccccc`,
      `.cdc.`,
      `.cdc.`,
      `.cdc.`,
      `.cdc.`,
      `.cdc.`,
      `ccccc`,
    ],
    palette: { c:`#5a5590`, d:`#3e3a6e` },
  },
  brokenColumn: {
    rows: [
      `..c..`,
      `.cdc.`,
      `.cdc.`,
      `ccccc`,
    ],
    palette: { c:`#5a5590`, d:`#3e3a6e` },
  },
  cloudlet: {
    rows: [
      `...ccc....`,
      `..cccccc..`,
      `.ccccccccc`,
      `cccccccccc`,
    ],
    palette: { c:`#4a457c` },
  },

  // Ranfisz: the desert and its plants
  barrel: {
    rows: [
      `.pyp.`,
      `.ooo.`,
      `olggo`,
      `olggo`,
      `olggo`,
      `.ooo.`,
    ],
    palette: { o:`#1d3a12`, g:`#3f7d24`, l:`#5da234`, p:`#f08cb4`, y:`#ffe08a` },
  },
  agave: {
    rows: [
      `l...l...l`,
      `.g..g..g.`,
      `.gl.g.lg.`,
      `..glglg..`,
      `.ggggggg.`,
    ],
    palette: { g:`#3f7d24`, l:`#69a948` },
  },
  pot: {
    rows: [
      `.l.l.l.`,
      `l.lll.l`,
      `.l.g.l.`,
      `...g...`,
      `.ppppp.`,
      `.pqqqp.`,
      `..ppp..`,
    ],
    palette: { l:`#69a948`, g:`#3f7d24`, p:`#b5623a`, q:`#8a4527` },
  },
  skull: {
    rows: [
      `h.......h`,
      `hh.bbb.hh`,
      `.hbbbbbh.`,
      `..bkbkb..`,
      `..bbbbb..`,
      `...bbb...`,
    ],
    palette: { h:`#b8ad94`, b:`#d8cfb8`, k:`#2a1f17` },
  },
  rock: {
    rows: [
      `..rrr...`,
      `.rrlrrr.`,
      `rrrrrrsr`,
      `srrrrsrr`,
    ],
    palette: { r:`#6b4f3a`, l:`#8a6a4a`, s:`#4a3628` },
  },
  tumbleweed: {
    rows: [
      `.t.tt.`,
      `t.tt.t`,
      `.tt.tt`,
      `t.t.t.`,
      `.tt.t.`,
    ],
    palette: { t:`#8a6a40` },
  },
  saguaro: {
    rows: [
      `...g...`,
      `..ggg..`,
      `..ggg.g`,
      `g.ggg.g`,
      `g.ggggg`,
      `ggggg..`,
      `..ggg..`,
      `..ggg..`,
      `..ggg..`,
      `..ggg..`,
    ],
    palette: { g:`#2f5a24` },
  },
  desertMoon: {
    rows: [
      `..mmmm..`,
      `.mmmmsm.`,
      `mmmmmmmm`,
      `mmsmmmmm`,
      `mmmmmmsm`,
      `mmmmmmmm`,
      `.mmsmmm.`,
      `..mmmm..`,
    ],
    palette: { m:`#f6d9a0`, s:`#d9b070` },
  },

  // Tomangelo: mountains, pines and iron
  pine: {
    rows: [
      `...w...`,
      `..wdw..`,
      `..ddd..`,
      `.wdddw.`,
      `.ddddd.`,
      `wdddddw`,
      `ddddddd`,
      `...b...`,
      `...b...`,
    ],
    palette: { d:`#1f3a2c`, w:`#c9d3ea`, b:`#3a2a22` },
  },
  ore: {
    rows: [
      `...ooo...`,
      `..osssoo.`,
      `.osrsssso`,
      `ossssrsso`,
      `osrssssso`,
      `ooooooooo`,
    ],
    palette: { o:`#1c2028`, s:`#56616f`, r:`#cf7638` },
  },
  mine: {
    rows: [
      `....ssssss....`,
      `..ssssssssss..`,
      `.sswwwwwwwwss.`,
      `.sswkkkkkkwss.`,
      `ssswkkkkkkwsss`,
      `ssswkkkkkkwsss`,
      `ssswkkkkkkwsss`,
      `ssswkkkkkkwsss`,
      `ssswrkkkkrwsss`,
      `ssswrrrrrrwsss`,
    ],
    palette: { s:`#3a4560`, w:`#6b4a2a`, k:`#07090f`, r:`#8a94a8` },
  },
  cart: {
    rows: [
      `...rr.r..`,
      `.orrrrro.`,
      `.mmmmmmm.`,
      `.mdmmmdm.`,
      `..mmmmm..`,
      `..k...k..`,
    ],
    palette: { r:`#cf7638`, o:`#8a4a22`, m:`#56616f`, d:`#2a3040`, k:`#0e1016` },
  },
  anvil: {
    rows: [
      `llllllll`,
      `.mmmmmm.`,
      `...mm...`,
      `..mmmm..`,
      `.mmmmmm.`,
    ],
    palette: { l:`#8a94a8`, m:`#3a4150` },
  },
  crescent: {
    rows: [
      `..mmm.`,
      `.mm...`,
      `mm....`,
      `mm....`,
      `mm....`,
      `.mm...`,
      `..mmm.`,
    ],
    palette: { m:`#dfe6f5` },
  },

  // Mechutea: moss, ferns, mushrooms and purple flowers, with fireflies above
  flowers: {
    rows: [
      `.p...p...`,
      `pyp.pyp..`,
      `.p...p.p.`,
      `.g.g.gpyp`,
      `.gg.gg.p.`,
      `gggggggg.`,
    ],
    palette: { p:`#a46ad8`, y:`#f2d6ff`, g:`#4f8a36` },
  },
  mossRock: {
    rows: [
      `..mmmm..`,
      `.mmpmmm.`,
      `mmssmmmm`,
      `osssssso`,
      `.oooooo.`,
    ],
    palette: { m:`#4f8a36`, p:`#a46ad8`, s:`#4a4a3a`, o:`#24331c` },
  },
  mushroom: {
    rows: [
      `..ppp..`,
      `.ppwpp.`,
      `ppppppp`,
      `...s...`,
      `...s...`,
      `..sss..`,
    ],
    palette: { p:`#8a4fc4`, w:`#f2d6ff`, s:`#d8cfb8` },
  },
  fern: {
    rows: [
      `f.....f`,
      `.f.f.f.`,
      `..fff..`,
      `f.fff.f`,
      `.fffff.`,
      `...f...`,
    ],
    palette: { f:`#4f8a36` },
  },
  log: {
    rows: [
      `.mmmmmmmmm..`,
      `bbbbbbbbbbrr`,
      `bbbbbbbbbrwr`,
      `bbbbbbbbbbrr`,
    ],
    palette: { m:`#5f9e3a`, b:`#4a3424`, r:`#8a6a40`, w:`#b08a5a` },
  },
  firefly: {
    rows: [
      `.y.`,
      `ywy`,
      `.y.`,
    ],
    palette: { y:`#c8e86a`, w:`#ffffcc` },
  },

  // Pooshek: a laboratory on the mesa
  lab: {
    rows: [
      `.....r......`,
      `.....o......`,
      `...oooooo...`,
      `..owwwwwwo..`,
      `.oooooooooo.`,
      `.owwwwwwwwo.`,
      `.owggwwggwo.`,
      `.owggwwggwo.`,
      `.owwwoowwwo.`,
      `.owwwoowwwo.`,
      `oooooooooooo`,
    ],
    palette: { o:`#14302a`, w:`#5d6f79`, g:`#7ee08a`, r:`#e05aa0` },
  },
  flask: {
    rows: FLASK_ROWS,
    palette: { o:`#14302a`, w:`#9fb4c0`, a:`#7ee08a` },
  },
  beaker: {
    rows: [
      `o...o`,
      `o...o`,
      `oaaao`,
      `oaaao`,
      `ooooo`,
    ],
    palette: { o:`#14302a`, a:`#e05aa0` },
  },
  antenna: {
    rows: [
      `...r...`,
      `...m...`,
      `..mmm..`,
      `...m...`,
      `..m.m..`,
      `..mmm..`,
      `..m.m..`,
      `.m.m.m.`,
      `.mmmmm.`,
      `.m...m.`,
      `m.m.m.m`,
      `mmmmmmm`,
      `m.....m`,
    ],
    palette: { m:`#5d6f79`, r:`#e05aa0` },
  },
  gooBarrel: {
    rows: [
      `.ggg.`,
      `ooooo`,
      `oyyyo`,
      `ooooo`,
      `oyyyo`,
      `ooooo`,
    ],
    palette: { o:`#2a3a34`, y:`#7ee08a`, g:`#b6f5c0` },
  },
  coil: {
    rows: [
      `.ccc.`,
      `ccccc`,
      `.ccc.`,
      `..m..`,
      `.mmm.`,
      `..m..`,
      `.mmm.`,
      `..m..`,
      `mmmmm`,
    ],
    palette: { c:`#9fe8ff`, m:`#5d6f79` },
  },
  spark: {
    rows: [
      `.c.`,
      `ccc`,
      `.c.`,
    ],
    palette: { c:`#9fe8ff` },
  },

  // Somka: slime everywhere, and bubbles rising from it
  slime: {
    rows: [
      `...l.....`,
      `..l.l....`,
      `...l..l..`,
      `.........`,
      `..ssss...`,
      `.sllsss..`,
      `sssssssss`,
    ],
    palette: { s:`#9c42aa`, l:`#f2aef0` },
  },
  gooJar: {
    rows: [
      `.ooo.`,
      `.o.o.`,
      `o...o`,
      `ogglo`,
      `ogggo`,
      `.ooo.`,
    ],
    palette: { o:`#c9b8e0`, g:`#9c42aa`, l:`#f2aef0` },
  },
  slimePillar: {
    rows: [
      `..s..`,
      `..s..`,
      `.sss.`,
      `.sls.`,
      `sssss`,
      `sslss`,
    ],
    palette: { s:`#9c42aa`, l:`#f2aef0` },
  },
  blob: {
    rows: [
      `..sss..`,
      `.sllss.`,
      `sssssss`,
    ],
    palette: { s:`#7a2f88`, l:`#c88ad8` },
  },
  bubble: {
    rows: [
      `.ll.`,
      `l.wl`,
      `l..l`,
      `.ll.`,
    ],
    palette: { l:`#e07aee`, w:`#ffffff` },
  },

  // Klimax: a nuclear plant next to Pooshek's mesa
  coolingTower: {
    rows: [
      `.cccccc.`,
      `..cccc..`,
      `..cccc..`,
      `..cccc..`,
      `.cccccc.`,
      `cccccccc`,
      `cccccccc`,
    ],
    palette: { c:`#6f7680` },
  },
  steam: {
    rows: [
      `.ss.`,
      `s..s`,
      `.ss.`,
    ],
    palette: { s:`#9aa2ac` },
  },
  wasteBarrel: {
    rows: [
      `.yyy.`,
      `ykkky`,
      `yykyy`,
      `ykkky`,
      `.yyy.`,
    ],
    palette: { y:`#e8c43a`, k:`#2a2410` },
  },
  pylon: {
    rows: [
      `..m..`,
      `mmmmm`,
      `..m..`,
      `.m.m.`,
      `.mmm.`,
      `m...m`,
      `m...m`,
    ],
    palette: { m:`#5d6f79` },
  },

  // Svebran: mountains made of earth and stone
  stonePillar: {
    rows: [
      `.ss.`,
      `ssss`,
      `slss`,
      `ssss`,
      `sssl`,
      `ssss`,
      `slss`,
    ],
    palette: { s:`#6b5a48`, l:`#8a7a62` },
  },
  boulder: {
    rows: [
      `..bbbb..`,
      `.blbbbb.`,
      `bbbbbbsb`,
      `bbbbbsbb`,
      `sbbbbbbs`,
    ],
    palette: { b:`#7a6a58`, l:`#a08a70`, s:`#4a3c30` },
  },

  // Kubixii: portals and cubes that fell through them
  portal: {
    rows: [
      `..pppp..`,
      `.p....p.`,
      `p..vv..p`,
      `p.vvvv.p`,
      `p.vvvv.p`,
      `p..vv..p`,
      `.p....p.`,
      `..pppp..`,
    ],
    palette: { p:`#f08a3a`, v:`#b07ce8` },
  },
  cube: {
    rows: [
      `ccc`,
      `cdc`,
      `ccc`,
    ],
    palette: { c:`#4aa8ff`, d:`#1d4a8a` },
  },

  // EMajster: plains, an aquarium and a little electricity
  aquarium: {
    rows: [
      `gggggggg`,
      `gwwwwwwg`,
      `gwfwwpwg`,
      `gwwwwpwg`,
      `gwwfwpwg`,
      `gssssssg`,
      `kkkkkkkk`,
      `.k....k.`,
    ],
    palette: { g:`#9fd0e8`, w:`#2a5a8a`, f:`#f08a3a`, p:`#5da234`, s:`#d8c48e`, k:`#3a3028` },
  },
  powerPole: {
    rows: [
      `mmmmmmm`,
      `m..m..m`,
      `...m...`,
      `...m...`,
      `...m...`,
      `...m...`,
      `...m...`,
      `...m...`,
    ],
    palette: { m:`#6b4a2a` },
  },
  tallGrass: {
    rows: [
      `.g..g.`,
      `.g.gg.`,
      `gggggg`,
    ],
    palette: { g:`#4f8a36` },
  },
  bolt: {
    rows: [
      `..y`,
      `.y.`,
      `yyy`,
      `.y.`,
      `y..`,
    ],
    palette: { y:`#ffe14a` },
  },

  // Mergatic: a grey moonscape with art worth looking at
  artFrame: {
    rows: [
      `ffffffff`,
      `fabbcaaf`,
      `fabcccaf`,
      `faabbaaf`,
      `ffffffff`,
      `..f..f..`,
      `.f....f.`,
    ],
    palette: { f:`#c8a24a`, a:`#2a3a6a`, b:`#e05a5a`, c:`#ffe14a` },
  },
  statue: {
    rows: [
      `.ss.`,
      `ssss`,
      `.ss.`,
      `.ss.`,
      `ssss`,
      `pppp`,
    ],
    palette: { s:`#c9cfe0`, p:`#6f7680` },
  },

  // Unux: a red, burning land
  lavaPool: {
    rows: [
      `..llll...`,
      `.lyyyyll.`,
      `lllllllll`,
    ],
    palette: { l:`#e0502a`, y:`#ffcc33` },
  },
  flame: {
    rows: [
      `..f..`,
      `.fyf.`,
      `fyyyf`,
      `.fyf.`,
    ],
    palette: { f:`#e0502a`, y:`#ffcc33` },
  },
  spike: {
    rows: [
      `..s..`,
      `..s..`,
      `.sss.`,
      `.sss.`,
      `sssss`,
    ],
    palette: { s:`#3a1414` },
  },
  ember: {
    rows: [
      `.e.`,
      `eye`,
      `.e.`,
    ],
    palette: { e:`#e0502a`, y:`#ffcc33` },
  },

  // Heartofmoe: a snowy birch forest
  birch: {
    rows: [
      `.ggg.`,
      `ggggg`,
      `ggggg`,
      `.ggg.`,
      `..w..`,
      `..k..`,
      `..w..`,
      `..w..`,
    ],
    palette: { g:`#b8c8d8`, w:`#f4f4f4`, k:`#2a2a2a` },
  },
  heartFlower: {
    rows: [
      `p.p`,
      `ppp`,
      `.p.`,
      `.g.`,
    ],
    palette: { p:`#f05a8a`, g:`#4f8a36` },
  },
  snowflake: {
    rows: [
      `.w.`,
      `www`,
      `.w.`,
    ],
    palette: { w:`#ffffff` },
  },

  // Selcior: everything built of blocks
  crate: {
    rows: [
      `oooooo`,
      `oyyyyo`,
      `oyooyo`,
      `oyyyyo`,
      `oooooo`,
    ],
    palette: { o:`#8a6a1a`, y:`#f2c94a` },
  },
  blockTower: {
    rows: [
      `bbbb`,
      `bkkb`,
      `bbbb`,
      `bkkb`,
      `bbbb`,
      `bkkb`,
      `bbbb`,
    ],
    palette: { b:`#c09a2a`, k:`#ffe68a` },
  },
  stairs: {
    rows: [
      `.....bb`,
      `...bbbb`,
      `.bbbbbb`,
      `bbbbbbb`,
    ],
    palette: { b:`#6f7680` },
  },

  // Blacky: darkness, dead trees and eyes in it
  deadTree: {
    rows: [
      `t...t.t`,
      `.t.t.t.`,
      `..ttt..`,
      `...t...`,
      `...t...`,
      `..ttt..`,
    ],
    palette: { t:`#2a2a38` },
  },
  shadowWisp: {
    rows: [
      `.s.`,
      `sss`,
      `.s.`,
    ],
    palette: { s:`#3a3a5a` },
  },
  eyesInDark: {
    rows: [ `w...w` ],
    palette: { w:`#c8f0ff` },
  },

  // Murshtin: walls to paint on and hide behind
  wall: {
    rows: [
      `bbbmbbbmbbbm`,
      `mmmmmmmmmmmm`,
      `bmbbbmbbbmbb`,
      `mmmmmmmmmmmm`,
      `bbbmbbbmbbbm`,
      `mmmmmmmmmmmm`,
      `bmbbbmbbbmbb`,
    ],
    palette: { b:`#8a3a2a`, m:`#5a2a20` },
  },
  mural: {
    rows: [
      `bbbmbbbmbbbm`,
      `mmmmmmmmmmmm`,
      `bmyybmbbcbbb`,
      `mmyymmmcccmm`,
      `bbbmbgggbbbm`,
      `mmmmmmgmmmmm`,
      `bmbbbmbbbmbb`,
    ],
    palette: { b:`#8a3a2a`, m:`#5a2a20`, y:`#ffe14a`, c:`#4a8aff`, g:`#4fbf6a` },
  },
  easel: {
    rows: [
      `.ffff.`,
      `.fabf.`,
      `.fbaf.`,
      `.ffff.`,
      `.f..f.`,
      `f....f`,
    ],
    palette: { f:`#8a6a40`, a:`#b03a5a`, b:`#4fbf6a` },
  },
  splat: {
    rows: [
      `.c..c`,
      `ccc.c`,
      `.cccc`,
      `c.cc.`,
      `..c..`,
    ],
    palette: { c:`#ffe14a` },
  },
  bird: {
    rows: [
      `m...m`,
      `.m.m.`,
      `..m..`,
    ],
    palette: { m:`#0c0c14` },
  },
  paintCan: {
    rows: [
      `.kk.`,
      `cccc`,
      `cyyc`,
      `cccc`,
    ],
    palette: { c:`#4a8aff`, y:`#ffe14a`, k:`#2a2a2a` },
  },
} satisfies Record<string, PixelMap>

export type PropName = keyof typeof PROPS

/** Props placed in a world */
export function createProps( ...entries:PlacedProp[] ): CharacterProp[] {
  return entries.map( ([ name, x, options = {} ]) => ({ ...PROPS[ name ], x, ...options }) )
}

/** A palette far away: darkened into the night of `base` by `amount` */
export function fadePalette( palette:Record<string, string>, base:string, amount:number ) {
  return Object.fromEntries( Object.entries( palette ).map( ([ key, color ]) => [ key, mix( color, base, amount ) ] ) )
}
