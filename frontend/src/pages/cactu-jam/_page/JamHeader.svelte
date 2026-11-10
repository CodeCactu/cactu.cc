<script lang="ts">
  import { onMount, type Snippet } from "svelte"
  import { observeSize } from "@lib/dom"
  import { keepWithin, WorldCanvas, type WorldScene } from "@fet/pixelWorld"
  import { shownCharacter, createWorldScene } from "@fet/characters"
  import { Hole } from "@fet/cellShapes"
  import { measureFrameClearance } from "@/layouts/AppLayout/frameClearance"
  import { createBandShape, type BandShape } from "./bandShape"
  import classes from "./JamHeader.module.css"

  /**
   * The jam's header: a low band of the shown character's world, with the title (`children`) in a pocket of void bitten into
   * its bottom left; on narrow screens the title lies below the band. The band is cut around wherever the title is, and
   * rebuilt with its world when its size changes
   */
  let { children }:{ children: Snippet } = $props()

  /** The world's pixel size in CSS px, and the room the band keeps around the title, in px */
  const BAND_PIXEL = 2
  const TITLE_CLEARANCE = 12

  let band = $state<HTMLElement>()
  let title = $state<HTMLElement>()
  let shape = $state.raw<BandShape>()
  let scene = $state.raw<WorldScene>()

  onMount( () => observeSize( band!, buildBand ) )

  /** The band's hole cut around the frame and the title, and the world for it */
  function buildBand() {
    if (!band || !title) return

    const box = band.getBoundingClientRect()
    const frameClearance = measureFrameClearance( box )
    const titleBox = title.getBoundingClientRect()
    const titleRect = !frameClearance.rail ? null : {
      left: titleBox.left - box.left - TITLE_CLEARANCE,
      top: titleBox.top - box.top - TITLE_CLEARANCE,
      right: titleBox.right - box.left + TITLE_CLEARANCE,
      bottom: titleBox.bottom - box.top + TITLE_CLEARANCE,
    }
    const bandShape = createBandShape( band.clientWidth, band.clientHeight, { ...frameClearance, title:titleRect } )

    shape = bandShape
    scene = createBandScene( bandShape, band.clientWidth, band.clientHeight )
  }

  /** The shown character's world laid out for the band; characters walk only right of the title's pocket, where the band reaches the ground */
  function createBandScene( bandShape:BandShape, width:number, height:number ) {
    const skyHeight = Math.round( bandShape.groundTop / BAND_PIXEL )
    const visibleFrom = Math.min( 0.6, (bandShape.titleRight + 30) / width )

    return createWorldScene( shownCharacter.id, {
      pixel: BAND_PIXEL,
      groundHeight: Math.ceil( height / BAND_PIXEL ) - skyHeight,
      hillHeights: [ Math.round( skyHeight * 0.45 ), Math.round( skyHeight * 0.22 ) ],
      lineCount: width < 700 ? 18 : 40,
      placeCharacter: character => keepWithin( character, visibleFrom, 0.97 ),
    } )
  }
</script>

<header class={classes.head}>
  <div class={classes.band} bind:this={band}>
    <Hole {shape}>
      <WorldCanvas {scene} />
    </Hole>
  </div>

  <div class={classes.title} bind:this={title}>
    {@render children()}
  </div>
</header>
