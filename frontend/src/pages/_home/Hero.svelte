<script lang="ts">
  import { onMount } from "svelte"
  import { shuffle } from "@lib/core/functions"
  import { createTranslator } from "@fet/translation"
  import { createPixelWorld, type WorldCharacter } from "@fet/pixelWorld"
  import { CHARACTER_IDS, LOCKED_CHARACTERS, shownCharacter, createWorldScene, type CharacterId } from "@fet/characters"
  import { BLOCK_SIZE, Hole } from "@fet/cellShapes"
  import { measureFrameClearance } from "@/layouts/AppLayout/frameClearance"
  import { createHeroShape, type HeroShape } from "./heroShape"
  import translation from "./_translation"
  import classes from "./Hero.module.css"
  import CharacterList from "./CharacterList.svelte"

  /** The world's pixel size in CSS px, and how long the old world takes to fade out */
  const HERO_PIXEL = 2
  const FADE_MS = 350

  const t = createTranslator( translation )

  /**
   * A new order on every visit, with the shown character (chosen, or the session's random one) first, its world shown.
   * Choosing another does not reorder the list until the next refresh
   */
  const order = shuffle( CHARACTER_IDS ).toSorted( (a, b) => Number( b === shownCharacter.id ) - Number( a === shownCharacter.id ) )

  let hero = $state<HTMLElement>()
  let world = $state<HTMLCanvasElement>()
  let panel = $state<HTMLElement>()
  let shape = $state<HeroShape>()
  let isSwitching = $state( true )

  let destroyWorld:undefined | (() => void)
  let switchId = 0

  onMount( () => {
    let timeout = 0
    let size = ``

    // The hero is rebuilt when its size changes, and its world with it
    const observer = new ResizeObserver( () => {
      const newSize = `${hero!.clientWidth}×${hero!.clientHeight}`
      if (newSize === size) return

      const isFirst = !size

      size = newSize
      clearTimeout( timeout )
      timeout = window.setTimeout( buildHero, isFirst ? 0 : 200 )
    } )

    observer.observe( hero! )

    return () => {
      observer.disconnect()
      destroyWorld?.()
    }
  } )

  /** The hero's hole and the character list's column cut from the same blocks, then the world inside */
  function buildHero() {
    if (!hero || !panel) return

    const box = hero.getBoundingClientRect()
    const frameClearance = measureFrameClearance( box )
    const clearance = { ...frameClearance, panelLeft:frameClearance.rail ? panel.getBoundingClientRect().left - box.left : null }
    const heroShape = createHeroShape( hero.clientWidth, hero.clientHeight, clearance )

    shape = heroShape

    showWorld()
  }

  /** Fades the old world out, then builds the shown character's world and fades it in */
  async function showWorld() {
    if (!hero || !world || !panel || !shape) return

    const id = shownCharacter.id
    const currentSwitch = ++switchId
    const heroShape = shape
    const target = world
    const { clientWidth:heroWidth, clientHeight:heroHeight } = hero

    // The ground's surface lies above the deepest bite of the void, so some of it always shows; on narrow screens above the character list's
    // band along the bottom too
    const charactersBand = heroShape.isBeside ? Infinity : panel.offsetTop - 12
    const groundTop = Math.min( charactersBand, (heroShape.rows - Math.max( ...heroShape.cut )) * BLOCK_SIZE - Math.round( heroHeight * 0.05 ) - 30 )
    const skyHeight = Math.round( groundTop / HERO_PIXEL )

    isSwitching = true
    if (destroyWorld) await new Promise( resolve => setTimeout( resolve, FADE_MS ) )
    if (currentSwitch !== switchId) return

    destroyWorld?.()
    destroyWorld = undefined

    const scene = createWorldScene( id, {
      pixel: HERO_PIXEL,
      groundHeight: Math.ceil( heroHeight / HERO_PIXEL ) - skyHeight,
      hillHeights: [ Math.round( skyHeight * 0.5 ), Math.round( skyHeight * 0.24 ) ],
      lineCount: heroWidth < 700 ? 25 : 60,
      placeCharacter: character => keepVisible( character, heroShape ),
    } )
    const { destroy } = await createPixelWorld( target, scene )

    if (currentSwitch !== switchId) return destroy()

    destroyWorld = destroy
    target.getBoundingClientRect()
    isSwitching = false
  }

  /**
   * Chooses a character, or, clicked again, takes the choice back: then the world of the list's first character (the one
   * shown when the page loaded) shows again
   */
  function select( id:CharacterId ) {
    const chosen = id === shownCharacter.chosen ? null : id
    const shown = chosen ?? order[ 0 ]!

    shownCharacter.choose( chosen )
    if (shown === shownCharacter.id) return

    shownCharacter.show( shown )
    showWorld()
  }

  /** Characters walk only where the void has not bitten off the ground, and not behind the character list */
  function keepVisible( character:WorldCharacter, heroShape:HeroShape ): WorldCharacter {
    const width = hero!.clientWidth
    const visibleFrom = Math.min( 0.5, (Math.max( ...heroShape.left.slice( -4 ) ) * BLOCK_SIZE + 20) / width )
    const visibleTo = (heroShape.sceneRight - 40) / width
    const [ from, to ] = character.walkRange ?? [ character.startX, character.startX ]
    const startX = Math.min( visibleTo - 0.06, Math.max( visibleFrom, character.startX ) )

    return { ...character, startX, walkRange:character.walkRange && [ Math.max( visibleFrom, from ), Math.min( visibleTo, to ) ] }
  }
</script>

<header class={classes.hero} bind:this={hero}>
  <Hole {shape}>
    <canvas class={[ classes.world, isSwitching && classes.isSwitching ]} aria-hidden="true" bind:this={world}></canvas>

    <aside class={classes.charactersPanel} bind:this={panel} aria-labelledby="charactersTitle">
      <h2 class={classes.charactersTitle} id="charactersTitle">{t( `charactersTitle` )}</h2>

      <CharacterList ids={order} locked={LOCKED_CHARACTERS} chosen={shownCharacter.chosen} onSelect={select} />
    </aside>
  </Hole>
</header>
