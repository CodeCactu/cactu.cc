<script module lang="ts">
  import type { CactuJamGame, GameId } from "@fet/backends/cactu"

  /** A place in a row as shown: a game, or the slot where a dragged game would land */
  export type TierEntry = { kind: `game`, game: CactuJamGame } | { kind: `slot` }
</script>

<script lang="ts">
  import { cubicOut } from "svelte/easing"
  import { flip } from "svelte/animate"
  import { createTranslator } from "@fet/translation"
  import translation from "./_translation"
  import GameThumb from "./GameThumb.svelte"
  import classes from "./CategoryTable.module.css"
  import type { JamCategory } from "./categories"

  /**
   * A category's table: a row per rating, the highest first, with its games (further right, rated higher) and the rating's
   * text. `entries` are each row's places as shown, by rating; `over` and `blocked` mark the row under a dragged game that
   * takes it or refuses it. Games and the slot slide when they move
   */
  let { category, entries, gameCount, ratedCount, openGameId, canVote, over, blocked, onOpen }:{
    category: JamCategory
    entries: Record<number, TierEntry[]>
    gameCount: number
    ratedCount: number
    openGameId: null | GameId
    canVote: boolean
    over: null | number
    blocked: null | number
    onOpen: (gameId:GameId) => void
  } = $props()

  const FLIP = { duration:200, easing:cubicOut }

  const t = createTranslator( translation )
  const id = $props.id()

  const highest = $derived( Math.max( 1, ...category.tiers.map( tier => tier.rating ) ) )
</script>

<section class={[ classes.category, ratedCount === gameCount && classes.isDone ]} aria-labelledby="{id}-title">
  <header class={classes.head}>
    <div>
      <h2 class={classes.title} id="{id}-title">{category.name.toLowerCase()}</h2>
      {#if category.description}<p class={classes.description}>{category.description}</p>{/if}
    </div>

    <p class={classes.count}>
      <b>{ratedCount} / {gameCount}</b>
      <span class={classes.label}>{t( `labels.rated` )}</span>
    </p>
  </header>

  <p class={[ classes.label, classes.scale ]} aria-hidden="true">
    <span>{t( `labels.lowerRated` )}</span>
    <span>{t( `labels.higherRated` )}</span>
  </p>

  <ol class={classes.tiers}>
    {#each category.tiers as tier (tier.rating)}
      <li
        class={[ classes.tier, tier.rating === over && classes.isOver, tier.rating === blocked && classes.isBlocked ]}
        style:--tier-light="{Math.round( tier.rating / highest * 100 )}%"
      >
        <span class={classes.rating}>{tier.rating}</span>

        <ol
          class={classes.games}
          aria-label={t( `labels.tier`, { category:category.name, rating:tier.rating } )}
          data-tier
          data-category={category.id}
          data-rating={tier.rating}
        >
          {#each entries[ tier.rating ] ?? [] as entry (entry.kind === `game` ? `game-${entry.game.id}` : `slot`)}
            {@const game = entry.kind === `game` ? entry.game : null}
            <li class={[ classes.tile, !game && classes.isSlot, game?.id === openGameId && classes.isOpen ]} data-game={game?.id} aria-hidden={!game} animate:flip={FLIP}>
              {#if game}
                <button class={[ classes.button, canVote && classes.isDraggable ]} type="button" aria-label={t( `actions.openGame`, { name:game.name } )} onclick={() => onOpen( game.id )}>
                  <GameThumb {game} class={classes.thumb} />
                </button>
              {/if}
            </li>
          {:else}
            {#if canVote}<li class={classes.empty} aria-hidden="true">{t( `phrases.emptyTier` )}</li>{/if}
          {/each}
        </ol>

        <p class={classes.text}>{tier.text}</p>
      </li>
    {/each}
  </ol>
</section>
