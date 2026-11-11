<script lang="ts">
  import { onMount } from "svelte"
  import { observeSize } from "@lib/dom"
  import { shuffle } from "@lib/core/functions"
  import { createTranslator } from "@fet/translation"
  import { keepWithin, WorldCanvas, type WorldScene } from "@fet/pixelWorld"
  import { LiveDot } from "@fet/icons"
  import { CHARACTER_IDS, LOCKED_CHARACTERS, shownCharacter, createWorldScene, type CharacterId } from "@fet/characters"
  import { BLOCK_SIZE, Hole } from "@fet/cellShapes"
  import { getJamPhase, jamEdition } from "@fet/cactuJam"
  import { measureFrameClearance } from "@/layouts/AppLayout/frameClearance"
  import { createHeroShape, type HeroShape } from "./heroShape"
  import translation from "./_translation"
  import classes from "./Hero.module.css"
  import CharacterList from "./CharacterList.svelte"

  /** The world's pixel size in CSS px */
  const HERO_PIXEL = 2

  const t = createTranslator( translation )

  /**
   * A new order on every visit, with the shown character (chosen, or the session's random one) first, its world shown.
   * Choosing another does not reorder the list until the next refresh
   */
  const order = shuffle( CHARACTER_IDS ).toSorted( (a, b) => Number( b === shownCharacter.id ) - Number( a === shownCharacter.id ) )

  let hero = $state<HTMLElement>()
  let panel = $state<HTMLElement>()
  let shape = $state.raw<HeroShape>()
  let scene = $state.raw<WorldScene>()

  // The chip shows only while the running edition is voted on: not while it loads, nor without the backend
  const jam = $derived( jamEdition.loaded && { number:jamEdition.loaded.number, phase:getJamPhase( jamEdition.loaded.votingOpenUntil ) } )

  onMount( () => {
    jamEdition.load()
    return observeSize( hero!, buildHero )
  } )

  /** The hero's hole and the character list's column cut from the same blocks, and the world for it */
  function buildHero() {
    if (!hero || !panel) return

    const box = hero.getBoundingClientRect()
    const frameClearance = measureFrameClearance( box )
    const clearance = { ...frameClearance, panelLeft:frameClearance.rail ? panel.getBoundingClientRect().left - box.left : null }

    shape = createHeroShape( hero.clientWidth, hero.clientHeight, clearance )
    scene = createHeroScene()
  }

  /**
   * The shown character's world laid out for the hero. The ground's surface lies above the deepest bite of the void, so some of
   * it always shows (on narrow screens above the character list's band along the bottom too); characters walk only where the
   * void has not bitten off the ground, and not behind the character list
   */
  function createHeroScene() {
    if (!hero || !panel || !shape) return

    const { clientWidth:width, clientHeight:height } = hero
    const charactersBand = shape.isBeside ? Infinity : panel.offsetTop - 12
    const groundTop = Math.min( charactersBand, (shape.rows - Math.max( ...shape.cut )) * BLOCK_SIZE - Math.round( height * 0.05 ) - 30 )
    const skyHeight = Math.round( groundTop / HERO_PIXEL )
    const visibleFrom = Math.min( 0.5, (Math.max( ...shape.left.slice( -4 ) ) * BLOCK_SIZE + 20) / width )
    const visibleTo = (shape.sceneRight - 40) / width

    return createWorldScene( shownCharacter.id, {
      pixel: HERO_PIXEL,
      groundHeight: Math.ceil( height / HERO_PIXEL ) - skyHeight,
      hillHeights: [ Math.round( skyHeight * 0.5 ), Math.round( skyHeight * 0.24 ) ],
      lineCount: width < 700 ? 25 : 60,
      placeCharacter: character => keepWithin( character, visibleFrom, visibleTo ),
    } )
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
    scene = createHeroScene()
  }
</script>

<header class={classes.hero} bind:this={hero}>
  <Hole {shape}>
    <WorldCanvas {scene} />

    <aside class={classes.charactersPanel} bind:this={panel} aria-labelledby="charactersTitle">
      <h2 class={classes.charactersTitle} id="charactersTitle">{t( `headings.characters` )}</h2>

      <CharacterList ids={order} locked={LOCKED_CHARACTERS} chosen={shownCharacter.chosen} onSelect={select} />
    </aside>
  </Hole>

  {#if jam?.phase.isVoting}
    <a class={classes.nowChip} href={shownCharacter.linkTo( `/cactu-jam` )}>
      <LiveDot size={10} />
      {jam.phase.timeLeft ? t( `phrases.nowChip`, { number:jam.number, timeLeft:jam.phase.timeLeft } ) : t( `phrases.nowChipOpen`, { number:jam.number } )}
      <span class={classes.nowArrow} aria-hidden="true">→</span>
    </a>
  {/if}
</header>
