<script lang="ts">
  import { onMount } from "svelte"
  import { loadSkin } from "./skin"
  import { drawHeadIcon } from "./headIcon"
  import classes from "./HeadGrid.module.css"
  import type { Attachment } from "svelte/attachments"
  import type { Head } from "./catalog"

  let { heads, onOpen }:{
    heads: Head[]
    onOpen: (head:Head) => void
  } = $props()

  const BATCH_SIZE = 120
  const ICON_SIZE = 68
  const LOAD_MARGIN = `300px`

  const iconHeads = new WeakMap<HTMLCanvasElement, Head>()

  let shownCount = $state( BATCH_SIZE )
  let sentinel = $state<HTMLElement>()
  let iconObserver:IntersectionObserver | undefined

  const shownHeads = $derived( heads.slice( 0, shownCount ) )

  onMount( () => () => iconObserver?.disconnect() )

  // While the grid's end is near the window, another batch comes; observing anew after each one asks again, so a tall
  // window fills up without scrolling
  $effect( () => {
    if (!sentinel || shownCount >= heads.length) return

    const target = sentinel

    const observer = new IntersectionObserver( ([ entry ]) => {
      if (entry?.isIntersecting) shownCount += BATCH_SIZE
    }, { rootMargin:LOAD_MARGIN } )

    observer.observe( target )
    return () => observer.disconnect()
  } )

  function observeIcon( head:Head ): Attachment<HTMLCanvasElement> {
    return canvas => {
      canvas.width = ICON_SIZE * devicePixelRatio
      canvas.height = ICON_SIZE * devicePixelRatio
      iconHeads.set( canvas, head )

      iconObserver ??= new IntersectionObserver( drawVisibleIcons, { rootMargin:LOAD_MARGIN } )
      iconObserver.observe( canvas )

      return () => iconObserver?.unobserve( canvas )
    }
  }

  function drawVisibleIcons( entries:IntersectionObserverEntry[] ) {
    for (const entry of entries) {
      const canvas = entry.target as HTMLCanvasElement
      const head = iconHeads.get( canvas )
      if (!entry.isIntersecting || !head) continue

      iconObserver?.unobserve( canvas )
      loadSkin( head.texture ).then( skin => drawHeadIcon( canvas, skin ), () => canvas.classList.add( classes.isBroken! ) )
    }
  }
</script>

<ul class={classes.grid}>
  {#each shownHeads as head (head.id)}
    <li>
      <button class={classes.card} title="{head.name} (#{head.id})" onclick={() => onOpen( head )}>
        <span class={classes.thumb}><canvas {@attach observeIcon( head )}></canvas></span>
        <span class={classes.name}>{head.name}</span>
        <span class={classes.id}>#{head.id}</span>
      </button>
    </li>
  {/each}
</ul>

<div class={classes.sentinel} bind:this={sentinel}></div>
