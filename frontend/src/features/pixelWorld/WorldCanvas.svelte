<script lang="ts">
  import { untrack } from "svelte"
  import { createPixelWorld } from "./createPixelWorld"
  import classes from "./WorldCanvas.module.css"
  import type { WorldScene } from "./types"

  /**
   * A pixel world on its own canvas, filling its positioned parent. Given a scene, it builds that world and fades it in; given
   * another, the old world fades out first. A build that a newer scene overtook is dropped, and the world stops with the
   * component. Without a scene nothing shows (a page passes one once it has measured its layout)
   */
  let { scene }:{
    scene?: WorldScene
  } = $props()

  /** How long the old world takes to fade out, in ms (as the CSS transition) */
  const FADE_MS = 350

  let canvas = $state<HTMLCanvasElement>()
  let isShown = $state( false )

  let destroyWorld:undefined | (() => void)
  let buildId = 0

  // A new scene shows a new world; the scene's own fields are read by the build, which must not re-run on them
  $effect( () => {
    const target = canvas
    const nextScene = scene
    if (!target || !nextScene) return

    untrack( () => show( target, nextScene ) )
  } )

  $effect( () => () => {
    buildId++
    destroyWorld?.()
  } )

  async function show( target:HTMLCanvasElement, nextScene:WorldScene ) {
    const currentBuild = ++buildId

    isShown = false
    if (destroyWorld) await new Promise( resolve => setTimeout( resolve, FADE_MS ) )
    if (currentBuild !== buildId) return

    destroyWorld?.()
    destroyWorld = undefined

    const { destroy } = await createPixelWorld( target, nextScene )
    if (currentBuild !== buildId) return destroy()

    destroyWorld = destroy

    // The new world's first frame is laid out before it fades in
    target.getBoundingClientRect()
    isShown = true
  }
</script>

<canvas class={[ classes.world, isShown && classes.isShown ]} aria-hidden="true" bind:this={canvas}></canvas>
