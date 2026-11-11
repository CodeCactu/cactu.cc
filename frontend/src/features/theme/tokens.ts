/*
  The design system's tokens: the single source of truth, written into the page's <head> by `createThemeStyle()`. Components use
  them as CSS custom properties (`var( --color-text )`)
*/

import type { Tint } from "./tint"

/** The cascade layers, lowest first (ARCHITECTURE.md, "Styling") */
const LAYERS = [ `reset`, `theme`, `lib`, `features`, `layout` ]

/**
 * The screen sizes a token can change at, each by the widest screen it covers, in px. Tokens and CSS modules use them in
 * media queries (CSS repeats the number: `@media (max-width: 820px)`)
 */
export const SCREENS = { narrow:820 }
type ScreenSize = keyof typeof SCREENS

/** A token's value: one for every screen, or a `base` one with others for the SCREENS it changes at */
type TokenValue = string | ({ base: string } & Partial<Record<ScreenSize, string>>)

/**
 * The tint's initial values, which `@property` needs; the tint script in <head> replaces them with the shown character's
 * before the first paint. Each is a token of its name (`--glow`)
 */
const DEFAULT_TINT:Tint = { glow:`#5b8ff0` }

const TOKENS = {
  // Colours. The void is the page's background, the same for every character: the brand's dark plate darkened, so the logo
  // always sits on it
  "color-void": `#09090f`,
  "color-text": `#ecebf5`,
  "color-text-soft": `#a9a6c8`,
  "color-text-faint": `#8f8cb4`,
  "color-text-strong": `#ffffff`,
  "color-current": `#8fd14a`,
  "color-live": `#e5be4b`,
  "color-hover": `#ffffff0b`,
  "color-line": `#ffffff10`,
  "color-night": `#2a2747`,

  // What went well (a valid vote, a rated game, the main button) and what can't be done (a refused drop)
  "color-positive": `#8fd14a`,
  "color-positive-deep": `#5da234`,
  "color-on-positive": `#14200a`,
  "color-negative": `#ca5b35`,

  // A quiet surface lying on the void, tinted by the character's light, and the edge of something lifted over the page
  "color-card": `color-mix( in oklab, var( --color-void ) 84%, var( --glow ) )`,
  "color-edge": `color-mix( in oklab, var( --glow ) 45%, var( --color-void ) )`,

  // The page's background: the void with the character's faint glows, fixed to the window, so anything lying over the page
  // can wear it and blend in
  "background-page": [
    `radial-gradient( 90% 60% at 80% -10%, color-mix( in oklab, var( --glow ) 5%, transparent ), transparent 70% ) fixed`,
    `radial-gradient( 70% 50% at 0% 100%, color-mix( in oklab, var( --glow ) 3.5%, transparent ), transparent 70% ) fixed`,
    `var( --color-void )`,
  ].join( `, ` ),

  // Corners, like the cactu letters: wide outside and tight inside. Smooth things use the wide one
  "radius-big": `24px`,
  "radius-round": `16px`,
  "radius-row": `12px`,
  "radius-tight": `7px`,

  // Fonts (their families come from Astro's font API): the brand's cactu for headings and names (the few glyphs it lacks
  // fall back), Atkinson Hyperlegible for text, JetBrains Mono for small labels
  "font-text-family": `var( --font-atkinson ), sans-serif`,
  "font-body": `400 16px / 1.55 var( --font-text-family )`,
  "font-cactu": `400 1em / 1 var( --font-cactu-family ), var( --font-text-family )`,
  "font-label": `700 11px / 1.2 var( --font-jetbrains ), ui-monospace, monospace`,
  "letter-spacing-cactu": `0.09em`,
  "letter-spacing-label": `0.04em`,

  // The frame: the rail's column beside the content, and on narrow screens the tab bar at the bottom instead
  "rail-width": { base:`190px`, narrow:`0px` },
  "tab-bar-height": `68px`,

  "motion-tint": `0.8s`,
} satisfies Record<string, TokenValue>

/**
 * The theme as CSS, for a `<style>` first in `<head>`: the layers' order (declared before any stylesheet, as the bundle may
 * put a component's layer first), the tint registered with `@property` so it fades between characters, and the tokens
 */
export function createThemeStyle() {
  const tintNames = Object.keys( DEFAULT_TINT ) as (keyof Tint)[]
  const tokens = Object.entries<TokenValue>({ ...DEFAULT_TINT, ...TOKENS })
  const tintTransition = tintNames.map( name => `--${name} var( --motion-tint )` ).join( `, ` )

  const createDeclarations = (screen:`base` | ScreenSize) => tokens.map( ([ name, value ]) => {
    const screenValue = typeof value === `string` ? (screen === `base` ? value : undefined) : value[ screen ]
    return screenValue === undefined ? `` : `--${name}:${screenValue};`
  } ).join( `` )

  // Wider screens first, so a narrower one's values win
  const screens = (Object.entries( SCREENS ) as [ScreenSize, number][]).toSorted( (a, b) => b[ 1 ] - a[ 1 ] )

  return [
    `@layer ${LAYERS.join( `, ` )};`,
    ...tintNames.map( name => `@property --${name} { syntax:"<color>"; inherits:true; initial-value:${DEFAULT_TINT[ name ]} }` ),
    `@layer theme {`,
    `:root { ${createDeclarations( `base` )} transition:${tintTransition} }`,
    ...screens.map( ([ screen, maxWidth ]) => `@media (max-width: ${maxWidth}px) { :root { ${createDeclarations( screen )} } }` ),
    `}`,
  ].join( `\n` )
}
