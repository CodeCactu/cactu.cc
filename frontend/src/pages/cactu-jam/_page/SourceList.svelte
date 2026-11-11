<script lang="ts">
  import { createTranslator } from "@fet/translation"
  import translation from "./_translation"
  import classes from "./SourceList.module.css"
  import GameThumb from "./GameThumb.svelte"
  import type { CactuJamGame, GameId } from "@fet/backends/cactu"

  /**
   * The source list: every game once, with a pill for every category it is rated in. A game dragged from here is copied onto
   * a category's row; a game dragged from a table back over the list leaves its category (`isRemoving` while it is over it).
   * A click opens the game's card
   */
  let { games, categoryIds, ratedIn, openGameId, canVote, isDraggingPlaced, isRemoving, onOpen }:{
    games: CactuJamGame[]
    categoryIds: string[]
    /** For every game, the categories it is rated in */
    ratedIn: Record<string, string[]>
    openGameId: null | GameId
    canVote: boolean
    isDraggingPlaced: boolean
    isRemoving: boolean
    onOpen: (gameId:GameId) => void
  } = $props()

  const t = createTranslator( translation )
  const id = $props.id()
</script>

<section class={[ classes.source, isRemoving && classes.isRemoving ]} data-source aria-labelledby="{id}-title">
  <header class={classes.header}>
    <h2 class={classes.title} id="{id}-title">{t( `headings.games` )}</h2>
    <span class={classes.label}>{t( `labels.gameCount`, { count:games.length } )}</span>
  </header>

  <ul class={classes.list}>
    {#each games as game (game.id)}
      {@const categories = ratedIn[ game.id ] ?? []}
      <li
        class={[ classes.row, categories.length === categoryIds.length && classes.isDone, game.id === openGameId && classes.isOpen ]}
        title={canVote ? t( `phrases.ratedIn`, { count:categories.length, total:categoryIds.length } ) : undefined}
        data-game={game.id}
      >
        <button class={[ classes.button, canVote && classes.isDraggable ]} type="button" aria-label={t( `actions.openGame`, { name:game.name } )} onclick={() => onOpen( game.id )}>
          <GameThumb {game} class={classes.thumb} />

          <span class={classes.text}>
            <b class={classes.name}>{game.name}</b>
            <span class={classes.author}>{game.author.name}</span>
            <span class={classes.pills} aria-hidden="true">
              {#each categoryIds as categoryId (categoryId)}
                <i class={[ categories.includes( categoryId ) && classes.isFull ]}></i>
              {/each}
            </span>
          </span>
        </button>
      </li>
    {/each}
  </ul>

  {#if isDraggingPlaced}
    <p class={classes.drop} aria-hidden="true">{t( `phrases.dropToRemove` )}</p>
  {/if}
</section>
