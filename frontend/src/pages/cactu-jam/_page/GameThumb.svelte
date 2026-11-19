<script lang="ts">
  import { clientConfig } from "@/config.client"
  import classes from "./GameThumb.module.css"
  import type { CactuJamGame } from "@fet/backends/cactu"

  /**
   * A game's thumbnail, a small zone in the portraits' frame: its picture from the backend, or without one the first letter of
   * its name. It is what a drag picks up and copies (`data-picture`)
   */
  let { game, class: className = `` }:{
    game: CactuJamGame
    class?: string
  } = $props()
</script>

<span class={[ classes.thumb, className ]} data-picture>
  {#if game.thumbnailUri}
    <img class={classes.image} src="{clientConfig.BACKEND_ORIGIN}{game.thumbnailUri}" alt="" loading="lazy" draggable="false" />
  {:else}
    <span class={classes.letter} aria-hidden="true">{game.name.slice( 0, 1 ).toLowerCase()}</span>
  {/if}
</span>
