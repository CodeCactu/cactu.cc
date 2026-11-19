<script lang="ts">
  import { untrack } from "svelte"
  import { observeSize } from "@lib/dom"
  import { createTranslator } from "@fet/translation"
  import { WorldCanvas } from "@fet/pixelWorld"
  import { Button, Checkbox, Chip, IconButton } from "@fet/controls"
  import { createWorldScene, shownCharacter } from "@fet/characters"
  import { createTextureUrl, loadSkin } from "./skin"
  import { MODEL_HEIGHT } from "./playerModel"
  import { translateCategory } from "./categories"
  import translation from "./_translation"
  import PlayerModel from "./PlayerModel.svelte"
  import classes from "./HeadDetails.module.css"
  import type { Head } from "./catalog"

  type ViewerSize = {
    width: number
    height: number
  }

  let { head, onClose, onSearch, onBrowse }:{
    /** The card is open while it is given */
    head: Head | null
    onClose: () => void
    onSearch: (text:string) => void
    /** Steps to the previous (-1) or next (1) head; without it the card has no arrows */
    onBrowse?: (step:number) => void
  } = $props()

  const VIEWER_PIXEL = 3

  /** Turns in degrees, while dragged in degrees per px; the spin in degrees per second */
  const START_TURN = { yaw:-25, pitch:-10 }
  const DRAG_TURN = { yaw:0.6, pitch:0.4, maxPitch:60 }
  const SPIN_SPEED = 18

  const BROWSE_KEYS:Record<string, number> = { ArrowLeft:-1, ArrowRight:1 }

  const t = createTranslator( translation )
  const id = $props.id()

  let dialog = $state<HTMLDialogElement>()
  let viewer = $state<HTMLElement>()
  let stage = $state<HTMLElement>()
  let shownHead = $state.raw<Head>()
  let viewerSize = $state.raw<ViewerSize>()
  let isSlim = $state( false )
  let hasOverlay = $state( true )
  let isCopied = $state( false )
  let yaw = $state( START_TURN.yaw )
  let pitch = $state( START_TURN.pitch )
  let isSpinning = $state( true )
  let dragPointer:number | null = null

  const skin = $derived( shownHead && loadSkin( shownHead.texture ) )
  const scene = $derived( viewerSize && createViewerScene( viewerSize.width, viewerSize.height ) )

  // A new head opens the card, its model turned to the start and spinning; the card stays on the last head while it closes
  $effect( () => {
    if (!head || !dialog) return

    shownHead = head
    isCopied = false
    isSpinning = true
    yaw = START_TURN.yaw
    pitch = START_TURN.pitch

    if (dialog.open) return

    dialog.showModal()
    untrack( measureViewer )
  } )

  $effect( () => {
    if (!head && dialog?.open) dialog.close()
  } )

  $effect( () => {
    if (viewer) return observeSize( viewer, measureViewer )
  } )

  $effect( () => {
    if (!head || !isSpinning || matchMedia( `(prefers-reduced-motion: reduce)` ).matches) return

    let frameId = 0
    let lastTime = performance.now()

    const spin = (time:number) => {
      yaw += SPIN_SPEED * Math.min( (time - lastTime) / 1000, 0.1 )
      lastTime = time
      frameId = requestAnimationFrame( spin )
    }

    frameId = requestAnimationFrame( spin )
    return () => cancelAnimationFrame( frameId )
  } )

  /** The viewer's size, kept while the card is closed (it has none then), so reopening it keeps its world */
  function measureViewer() {
    const width = viewer?.clientWidth ?? 0
    const height = viewer?.clientHeight ?? 0
    if (!width || (width === viewerSize?.width && height === viewerSize.height)) return

    viewerSize = { width, height }
  }

  // `closedby="any"` does this where it is supported
  function closeOnBackdrop( event:MouseEvent ) {
    if (!dialog || event.target !== dialog) return

    const box = dialog.getBoundingClientRect()
    const isOutside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom
    if (isOutside) dialog.close()
  }

  function createViewerScene( width:number, height:number ) {
    const modelScale = Number( getComputedStyle( stage! ).scale ) || 1
    const groundTop = height / 2 + (MODEL_HEIGHT / 2 - 16) * modelScale
    const skyHeight = Math.round( groundTop / VIEWER_PIXEL )

    const scene = createWorldScene( shownCharacter.id, {
      pixel: VIEWER_PIXEL,
      groundHeight: Math.ceil( height / VIEWER_PIXEL ) - skyHeight,
      hillHeights: [ Math.round( skyHeight * 0.3 ), Math.round( skyHeight * 0.14 ) ],
      lineCount: 10,
    } )

    return { ...scene, characters:[], trail:undefined }
  }

  function startDrag( event:PointerEvent ) {
    dragPointer = event.pointerId
    isSpinning = false
    viewer?.setPointerCapture( event.pointerId )
  }

  function drag( event:PointerEvent ) {
    if (event.pointerId !== dragPointer) return

    yaw += event.movementX * DRAG_TURN.yaw
    pitch = Math.max( -DRAG_TURN.maxPitch, Math.min( DRAG_TURN.maxPitch, pitch - event.movementY * DRAG_TURN.pitch ) )
  }

  function browseWithKeys( event:KeyboardEvent ) {
    const step = BROWSE_KEYS[ event.key ]
    if (!onBrowse || !step) return

    // Arrows move the caret in a text field
    const isTyping = event.target instanceof HTMLInputElement && event.target.type !== `checkbox`
    if (isTyping) return

    event.preventDefault()
    onBrowse( step )
  }

  async function copyId() {
    if (!shownHead || !navigator.clipboard) return

    await navigator.clipboard.writeText( `#${shownHead.id}` )
    isCopied = true
  }
</script>

<dialog class={classes.details} {id} aria-labelledby="{id}-name" closedby="any" bind:this={dialog} onclose={onClose} onclick={closeOnBackdrop} onkeydown={browseWithKeys}>
  <IconButton class={classes.close} icon="close" label={t( `actions.close` )} commandfor={id} command="close" />

  <div
    class={classes.viewer}
    role="img"
    aria-label={shownHead?.name}
    title={t( `phrases.rotateHint` )}
    bind:this={viewer}
    onpointerdown={startDrag}
    onpointermove={drag}
    onpointerup={() => dragPointer = null}
    onpointercancel={() => dragPointer = null}
    ondblclick={() => isSpinning = true}
  >
    <WorldCanvas {scene} />

    {#if onBrowse}
      <IconButton class="{classes.browse} {classes.isPrevious}" icon="previous" label={t( `actions.previous` )} onclick={() => onBrowse( -1 )} onpointerdown={event => event.stopPropagation()} />
      <IconButton class="{classes.browse} {classes.isNext}" icon="next" label={t( `actions.next` )} onclick={() => onBrowse( 1 )} onpointerdown={event => event.stopPropagation()} />
    {/if}

    <div class={classes.stage} bind:this={stage}>
      {#await skin then loadedSkin}
        {#if loadedSkin}<PlayerModel skin={loadedSkin} {isSlim} {hasOverlay} {yaw} {pitch} />{/if}
      {:catch}
        <p class={classes.skinFailed}>{t( `phrases.skinFailed` )}</p>
      {/await}
    </div>
  </div>

  {#if shownHead}
    <div class={classes.info}>
      <p class={classes.category}>{translateCategory( shownHead.category )}</p>
      <h2 class={classes.name} id="{id}-name">{shownHead.name}</h2>

      {#if shownHead.hasBody === false}<p class={classes.note}>{t( `phrases.noBody` )}</p>{/if}

      <ol class={classes.steps}>
        <li>{t( `phrases.steps.craft` )}</li>
        <li>{t( `phrases.steps.rename` )} <b>#{shownHead.id}</b></li>
        <li>{t( `phrases.steps.combine` )}</li>
      </ol>

      <Button onclick={copyId}>{t( isCopied ? `actions.copied` : `actions.copy`, { id:String( shownHead.id ) } )}</Button>

      {#if shownHead.tags.length}
        <div class={classes.tags}>
          {#each shownHead.tags as tag, index (index)}<Chip onclick={() => onSearch( tag )}>{tag}</Chip>{/each}
        </div>
      {/if}

      <div class={classes.options}>
        <Checkbox bind:checked={isSlim}>{t( `labels.slim` )}</Checkbox>
        <Checkbox bind:checked={hasOverlay}>{t( `labels.overlay` )}</Checkbox>
        <a class={classes.textureLink} href={createTextureUrl( shownHead.texture )} target="_blank" rel="noopener">{t( `actions.textureLink` )}</a>
      </div>
    </div>
  {/if}
</dialog>
