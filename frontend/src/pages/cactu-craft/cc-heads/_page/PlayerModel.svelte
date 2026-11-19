<script lang="ts">
  import { createBoxFaces, createModelParts, createOverlayScale, MODEL_SCALE, type ModelPart } from "./playerModel"
  import classes from "./PlayerModel.module.css"

  /** Drawn around its middle, so its parent centres it */
  let { skin, isSlim, hasOverlay, yaw, pitch }:{
    skin: HTMLCanvasElement
    isSlim: boolean
    hasOverlay: boolean
    /** In degrees */
    yaw: number
    /** In degrees */
    pitch: number
  } = $props()

  const skinUrl = $derived( `url(${skin.toDataURL()})` )
  const parts = $derived( createModelParts( isSlim ) )
</script>

{#snippet box( part:ModelPart, corner:[x:number, y:number], transform?:string )}
  <div class={classes.box} style:transform={transform}>
    {#each createBoxFaces( part, corner ) as face, index (index)}
      <div
        class={classes.face}
        style:--width={face.width}
        style:--height={face.height}
        style:--skin-x={face.skin[ 0 ]}
        style:--skin-y={face.skin[ 1 ]}
        style:--turn={face.turn}
        style:--distance={face.distance}
      ></div>
    {/each}
  </div>
{/snippet}

<div class={classes.model} style:--skin={skinUrl} style:--pixel="{MODEL_SCALE}px" style:transform="translateY( -16px ) rotateX( {pitch}deg ) rotateY( {yaw}deg )">
  {#each parts as part, index (index)}
    <div class={classes.part} style:transform="translate3d( {part.x * MODEL_SCALE}px, {part.y * MODEL_SCALE}px, 0 )">
      {@render box( part, part.skin )}
      {#if hasOverlay}{@render box( part, part.overlaySkin, createOverlayScale( part ) )}{/if}
    </div>
  {/each}
</div>
