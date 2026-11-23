<script lang="ts">
  import { untrack } from "svelte"
  import { observeSize } from "@lib/dom"
  import { createTranslator, defaultLanguage } from "@fet/translation"
  import { Button, Checkbox, IconButton } from "@fet/controls"
  import { CactuError, deleteCactuSatelliteScan, saveCactuSatelliteScanVisibility, type CactuSatelliteScan } from "@fet/backends/cactu"
  import { clientConfig } from "@/config.client"
  import { formatScanDate } from "./scanDate"
  import { findPixel, fitView, zoomView, type MapView, type Point, type Size } from "./mapView"
  import translation from "./_translation"
  import classes from "./ScanViewer.module.css"

  type ImageStatus = `loading` | `loaded` | `failed`

  let { scan, olderScan, newerScan, canManage, onOpen, onClose, onChange, onDelete, onGone }:{
    /** The viewer is open while it is given */
    scan: CactuSatelliteScan | null
    olderScan?: CactuSatelliteScan
    newerScan?: CactuSatelliteScan
    canManage: boolean
    onOpen: (scan:CactuSatelliteScan) => void
    onClose: () => void
    onChange: (scan:CactuSatelliteScan) => void
    onDelete: (scanId:string) => void
    /** The backend no longer has the scan for this account */
    onGone: (scanId:string) => void
  } = $props()

  const WHEEL_ZOOM = 0.0015
  const BUTTON_ZOOM = 2

  const t = createTranslator( translation )
  const numberFormat = new Intl.NumberFormat( defaultLanguage )
  const id = $props.id()

  let dialog = $state<HTMLDialogElement>()
  let map = $state<HTMLElement>()
  let shownScan = $state.raw<CactuSatelliteScan>()
  let mapSize = $state.raw<Size>()
  let view = $state.raw<MapView>()
  let imageStatus = $state<ImageStatus>( `loading` )
  let pointerAt = $state.raw<Point | null>( null )
  let showsCircles = $state( false )
  let action = $state.raw<Promise<unknown> | null>( null )
  let isActionFailed = $state( false )
  let isConfirmingDelete = $state( false )
  const pointers = new Map<number, Point>()

  // Without a view of its own (`view` undefined), the map shows the whole image, also after a resize
  const fittedView = $derived( mapSize && shownScan && fitView( mapSize, shownScan ) )
  const shownView = $derived( view ?? fittedView )
  const minScale = $derived( (fittedView?.scale ?? 1) / 2 )
  const hoveredPixel = $derived( shownView && pointerAt && findPixel( shownView, pointerAt ) )
  const hoveredBlock = $derived( shownScan && hoveredPixel && findBlock( shownScan, hoveredPixel ) )

  $effect( () => {
    if (!scan || !dialog) return

    const isNewScan = untrack( () => shownScan?.id !== scan.id )

    if (isNewScan) {
      view = undefined
      imageStatus = `loading`
      isConfirmingDelete = false
      isActionFailed = false
    }

    shownScan = scan
    if (!dialog.open) dialog.showModal()
  } )

  $effect( () => {
    if (!scan && dialog?.open) dialog.close()
  } )

  $effect( () => {
    if (map) return observeSize( map, measureMap )
  } )

  // A listener of its own: Svelte's `onwheel` is passive, and the page must not scroll under the map
  $effect( () => {
    const element = map
    if (!element) return

    const zoomWithWheel = (event:WheelEvent) => {
      event.preventDefault()
      zoomAt( Math.exp( -event.deltaY * WHEEL_ZOOM ), locate( event ) )
    }

    element.addEventListener( `wheel`, zoomWithWheel, { passive:false } )
    return () => element.removeEventListener( `wheel`, zoomWithWheel )
  } )

  function measureMap() {
    const width = map?.clientWidth ?? 0
    const height = map?.clientHeight ?? 0
    if (!width || (width === mapSize?.width && height === mapSize.height)) return

    mapSize = { width, height }
  }

  /** The block under an image pixel, or null outside the image */
  function findBlock( shown:CactuSatelliteScan, pixel:Point ) {
    const isOutside = pixel.x < 0 || pixel.y < 0 || pixel.x >= shown.width || pixel.y >= shown.height
    if (isOutside) return null

    return { x:shown.origin.x + Math.floor( pixel.x ), z:shown.origin.z + Math.floor( pixel.y ) }
  }

  function locate( event:MouseEvent ) {
    const box = map!.getBoundingClientRect()
    return { x:event.clientX - box.left, y:event.clientY - box.top }
  }

  /** Around `at`, a point of the map; around its centre without it */
  function zoomAt( factor:number, at?:Point ) {
    if (!shownView || !mapSize) return
    view = zoomView( shownView, factor, at ?? { x:mapSize.width / 2, y:mapSize.height / 2 }, minScale )
  }

  /** The map's own buttons are pressed, not the map */
  function isOnButton( event:MouseEvent ) {
    return event.target instanceof Element && !!event.target.closest( `button` )
  }

  function zoomInAt( event:MouseEvent ) {
    if (!isOnButton( event )) zoomAt( BUTTON_ZOOM, locate( event ) )
  }

  function pressMap( event:PointerEvent ) {
    if (!shownView) return

    if (isOnButton( event )) return

    map!.setPointerCapture( event.pointerId )
    pointers.set( event.pointerId, locate( event ) )
  }

  /** One pointer pans; two pinch, zooming around the point between them */
  function moveOnMap( event:PointerEvent ) {
    const at = locate( event )
    const last = pointers.get( event.pointerId )

    pointerAt = at
    if (!last || !shownView) return

    pointers.set( event.pointerId, at )

    if (pointers.size === 1) {
      view = { ...shownView, x:shownView.x + at.x - last.x, y:shownView.y + at.y - last.y }
      return
    }

    const other = [ ...pointers ].find( ([ pointerId ]) => pointerId !== event.pointerId )?.[ 1 ]
    if (!other) return

    const lastMiddle = { x:(last.x + other.x) / 2, y:(last.y + other.y) / 2 }
    const middle = { x:(at.x + other.x) / 2, y:(at.y + other.y) / 2 }
    const zoomed = zoomView( shownView, Math.hypot( at.x - other.x, at.y - other.y ) / Math.hypot( last.x - other.x, last.y - other.y ), lastMiddle, minScale )

    view = { ...zoomed, x:zoomed.x + middle.x - lastMiddle.x, y:zoomed.y + middle.y - lastMiddle.y }
  }

  function releaseMap( event:PointerEvent ) {
    pointers.delete( event.pointerId )
  }

  function browseWithKeys( event:KeyboardEvent ) {
    const neighbour = { ArrowLeft:olderScan, ArrowRight:newerScan }[ event.key ]
    if (!neighbour) return

    event.preventDefault()
    onOpen( neighbour )
  }

  // `closedby="any"` does this where it is supported
  function closeOnBackdrop( event:MouseEvent ) {
    if (!dialog || event.target !== dialog) return

    const box = dialog.getBoundingClientRect()
    const isOutside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom
    if (isOutside) dialog.close()
  }

  function toggleHidden() {
    const target = shownScan
    if (!target || action) return

    isActionFailed = false
    action = saveCactuSatelliteScanVisibility( target.id, !target.hidden )
      .then( onChange, (error:unknown) => failAction( target, error ) )
      .finally( () => action = null )
  }

  function deleteScan() {
    const target = shownScan
    if (!target || action) return

    isActionFailed = false
    action = deleteCactuSatelliteScan( target.id )
      .then( () => onDelete( target.id ), (error:unknown) => failAction( target, error ) )
      .finally( () => action = null )
  }

  function failAction( target:CactuSatelliteScan, error:unknown ) {
    if (error instanceof CactuError && error.status === 404) onGone( target.id )
    else isActionFailed = true
  }
</script>

<dialog class={classes.viewer} {id} aria-labelledby="{id}-world" closedby="any" bind:this={dialog} onclose={onClose} onclick={closeOnBackdrop} onkeydown={browseWithKeys}>
  <div
    class={classes.map}
    role="img"
    aria-label={shownScan && `${shownScan.world}, ${formatScanDate( shownScan )}`}
    title={t( `phrases.mapHint` )}
    bind:this={map}
    onpointerdown={pressMap}
    onpointermove={moveOnMap}
    onpointerup={releaseMap}
    onpointercancel={releaseMap}
    onpointerleave={() => pointerAt = null}
    ondblclick={zoomInAt}
  >
    {#if shownScan && shownView}
      <div
        class={classes.layer}
        style:width="{shownScan.width}px"
        style:height="{shownScan.height}px"
        style:transform="translate( {shownView.x}px, {shownView.y}px ) scale( {shownView.scale} )"
        style:--map-scale={shownView.scale}
      >
        {#key shownScan.id}
          <img
            class={classes.image}
            src={clientConfig.BACKEND_ORIGIN + shownScan.imageUrl}
            width={shownScan.width}
            height={shownScan.height}
            alt=""
            draggable="false"
            onload={() => imageStatus = `loaded`}
            onerror={() => imageStatus = `failed`}
          />
        {/key}

        {#if showsCircles}
          <svg class={classes.circles} viewBox="0 0 {shownScan.width} {shownScan.height}" aria-hidden="true">
            {#each shownScan.circles as circle, index (index)}
              <circle cx={circle.x - shownScan.origin.x} cy={circle.z - shownScan.origin.z} r={circle.radius} />
            {/each}
          </svg>
        {/if}
      </div>
    {/if}

    {#if imageStatus !== `loaded`}
      <p class={classes.mapStatus}>{t( imageStatus === `failed` ? `phrases.imageFailed` : `phrases.imageLoading` )}</p>
    {/if}

    <p class={classes.coordinates} aria-live="off">
      {#if hoveredBlock}
        {t( `labels.coordinates`, { x:String( hoveredBlock.x ), z:String( hoveredBlock.z ) } )}
      {:else}
        {t( `labels.outsideMap` )}
      {/if}
    </p>

    <div class={classes.zoom}>
      <Button variant="quiet" aria-label={t( `actions.zoomIn` )} onclick={() => zoomAt( BUTTON_ZOOM )}>+</Button>
      <Button variant="quiet" aria-label={t( `actions.zoomOut` )} onclick={() => zoomAt( 1 / BUTTON_ZOOM )}>−</Button>
      <Button variant="quiet" onclick={() => view = undefined}>{t( `actions.fit` )}</Button>
    </div>

    {#if olderScan}
      <IconButton class="{classes.browse} {classes.isOlder}" icon="previous" label={t( `actions.older` )} onclick={() => onOpen( olderScan )} />
    {/if}
    {#if newerScan}
      <IconButton class="{classes.browse} {classes.isNewer}" icon="next" label={t( `actions.newer` )} onclick={() => onOpen( newerScan )} />
    {/if}
  </div>

  {#if shownScan}
    <div class={classes.info}>
      <IconButton class={classes.close} icon="close" label={t( `actions.close` )} commandfor={id} command="close" />

      <h2 class={classes.world} id="{id}-world">{shownScan.world}</h2>
      <p class={classes.date}>{formatScanDate( shownScan )}</p>

      <p class={classes.badges}>
        <span class={classes.badge}>{t( `labels.kinds.${shownScan.kind}` )}</span>
        {#if shownScan.hidden}<span class={[ classes.badge, classes.isHiddenBadge ]}>{t( `labels.hidden` )}</span>{/if}
      </p>

      <p class={classes.size}>{t( `labels.size`, { width:numberFormat.format( shownScan.width ), height:numberFormat.format( shownScan.height ) } )}</p>

      {#if shownScan.hidden}<p class={classes.note}>{t( `phrases.hiddenNote` )}</p>{/if}

      <Checkbox bind:checked={showsCircles}>{t( `labels.circles` )}</Checkbox>
      <p class={classes.hint}>{t( `phrases.noData` )}</p>

      {#if canManage}
        <div class={classes.manage}>
          {#if isConfirmingDelete}
            <p class={classes.confirm}>{t( `phrases.confirmDelete` )}</p>
            <div class={classes.manageButtons}>
              <Button variant="danger" disabled={!!action} onclick={deleteScan}>{t( `actions.confirmDelete` )}</Button>
              <Button variant="quiet" disabled={!!action} onclick={() => isConfirmingDelete = false}>{t( `actions.cancel` )}</Button>
            </div>
          {:else}
            <div class={classes.manageButtons}>
              <Button variant="quiet" disabled={!!action} onclick={toggleHidden}>{t( shownScan.hidden ? `actions.show` : `actions.hide` )}</Button>
              <Button variant="danger" disabled={!!action} onclick={() => isConfirmingDelete = true}>{t( `actions.delete` )}</Button>
            </div>
          {/if}

          {#if isActionFailed}<p class={classes.failed} role="alert">{t( `phrases.actionFailed` )}</p>{/if}
        </div>
      {/if}
    </div>
  {/if}
</dialog>
