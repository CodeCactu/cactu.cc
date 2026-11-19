<script lang="ts">
  import { createHolePath, type BlockShape } from "./blocks"
  import classes from "./Hole.module.css"
  import type { Snippet } from "svelte"

  /**
   * A hole in the void, cut in blocks: its content shows only inside the shape, and the void lies over it like a sheet with
   * the hole cut in it, casting a soft shadow down and right into it. It fills its parent, which must be positioned; until
   * the shape is known the content shows whole. The shapes go into a style of its own in <head>, by its id, so its elements
   * stay plain and two holes never meet
   */
  let { shape, children }:{
    shape?: BlockShape
    children: Snippet
  } = $props()

  /** A rectangle far past any screen, so with the hole cut out of it (`evenodd`) it is the void around the hole */
  const VOID_BOUNDS = `M-10000 -10000H20000V20000H-10000Z`

  const id = $props.id()
  const path = $derived( shape ? createHolePath( shape ) : `` )
  const shapeStyle = $derived( path && [
    `#${id}-hole { clip-path:path( evenodd, "${path}" ) }`,
    `#${id}-void { clip-path:path( evenodd, "${VOID_BOUNDS}${path}" ) }`,
  ].join( `\n` ) )
</script>

<svelte:head>
  {#if shapeStyle}
    <svelte:element this={`style`} id="{id}-shape">{shapeStyle}</svelte:element>
  {/if}
</svelte:head>

<div class={classes.content} id="{id}-hole">
  {@render children()}

  {#if path}
    <div class={classes.shadow}>
      <div class={classes.void} id="{id}-void"></div>
    </div>
  {/if}
</div>
