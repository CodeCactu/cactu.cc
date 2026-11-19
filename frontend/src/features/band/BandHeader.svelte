<script lang="ts">
  import { onMount, type Snippet } from "svelte"
  import { observeSize } from "@lib/dom"
  import { keepWithin, WorldCanvas, type WorldCharacter } from "@fet/pixelWorld"
  import { shownCharacter, createWorldScene } from "@fet/characters"
  import { Hole, measureFrameClearance } from "@fet/cellShapes"
  import { createBandShape, type BandShape } from "./bandShape"
  import classes from "./BandHeader.module.css"

  type BandLayout = {
    shape: BandShape
    width: number
    height: number
  }

  /**
   * A page's header: a low band of the shown character's world, with the title (`children`) in a pocket of void bitten into
   * its bottom left; on narrow screens the title lies below the band. The band is cut around wherever the title is, and
   * rebuilt with its world when its size changes
   */
  let { children, guests = [] }:{
    children: Snippet
    /**
     * Characters standing in the world besides its own, right of the title's pocket (their `startX` is a share of that part);
     * while they are a promise, the world waits for them
     */
    guests?: WorldCharacter[] | Promise<WorldCharacter[]>
  } = $props()

  /** The world's pixel size in CSS px, the room the band keeps around the title, in px, and where the visible part ends */
  const BAND_PIXEL = 2
  const TITLE_CLEARANCE = 12
  const VISIBLE_TO = 0.97

  let band = $state<HTMLElement>()
  let title = $state<HTMLElement>()
  let layout = $state.raw<BandLayout>()
  let shownGuests = $state.raw<WorldCharacter[]>()

  const scene = $derived( layout && shownGuests && createBandScene( layout.shape, layout.width, layout.height, shownGuests ) )

  onMount( () => observeSize( band!, buildBand ) )

  // A newer `guests` drops the promise of older ones; a failed promise brings none
  $effect( () => {
    const given = guests
    let isCurrent = true

    if (given instanceof Promise) {
      given.catch( () => [] ).then( resolved => {
        if (isCurrent) shownGuests = resolved
      } )
    } else {
      shownGuests = given
    }

    return () => isCurrent = false
  } )

  /** The band's hole cut around the frame and the title */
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

    const width = band.clientWidth
    const height = band.clientHeight
    const shape = createBandShape( width, height, { ...frameClearance, title:titleRect } )

    layout = { shape, width, height }
  }

  /**
   * The shown character's world laid out for the band, with the guests first (a character standing on another is hidden).
   * Everyone walks only right of the title's pocket, where the band reaches the ground; in a world without ground the
   * guests float too
   */
  function createBandScene( bandShape:BandShape, width:number, height:number, bandGuests:WorldCharacter[] ) {
    const skyHeight = Math.round( bandShape.groundTop / BAND_PIXEL )
    const visibleFrom = Math.min( 0.6, (bandShape.titleRight + 30) / width )

    const scene = createWorldScene( shownCharacter.id, {
      pixel: BAND_PIXEL,
      groundHeight: Math.ceil( height / BAND_PIXEL ) - skyHeight,
      hillHeights: [ Math.round( skyHeight * 0.45 ), Math.round( skyHeight * 0.22 ) ],
      lineCount: width < 700 ? 18 : 40,
      placeCharacter: character => keepWithin( character, visibleFrom, VISIBLE_TO ),
    } )

    const placedGuests = bandGuests.map( guest => ({
      ...guest,
      startX: visibleFrom + guest.startX * (VISIBLE_TO - visibleFrom),
      isFloating: guest.isFloating || !scene.ground,
    }) )

    return { ...scene, characters:[ ...placedGuests, ...scene.characters ] }
  }
</script>

<header class={classes.head}>
  <div class={classes.band} bind:this={band}>
    <Hole shape={layout?.shape}>
      <WorldCanvas {scene} />
    </Hole>
  </div>

  <div class={classes.title} bind:this={title}>
    {@render children()}
  </div>
</header>
