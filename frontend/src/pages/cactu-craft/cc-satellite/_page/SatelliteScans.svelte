<script lang="ts">
  import { onMount, untrack } from "svelte"
  import { createTranslator, defaultLanguage } from "@fet/translation"
  import { Button, Chip } from "@fet/controls"
  import { BandHeader } from "@fet/band"
  import { CactuError, loadCactuSatelliteScan, loadCactuSatelliteScans, type CactuSatelliteScan } from "@fet/backends/cactu"
  import { auth, LOGIN_DIALOG_ID } from "@fet/auth"
  import translation from "./_translation"
  import ScanViewer from "./ScanViewer.svelte"
  import ScanList from "./ScanList.svelte"
  import classes from "./SatelliteScans.module.css"

  type Access = `checking` | `guest` | `noAccess` | `unreachable` | `granted`

  type LoadedScans = {
    scans: CactuSatelliteScan[]
    hasMore: boolean
  }

  type LoadFailure = `noAccess` | `failed`

  type Notice = `scanGone` | `scanDeleted` | `linkFailed`

  /* The world filter lives in the URL (`?world=`), the open scan in its hash (`#<id>`), so both survive a refresh and travel with links */

  const WORLD_PARAM = `world`
  const PAGE_SIZE = 50

  const t = createTranslator( translation )
  const numberFormat = new Intl.NumberFormat( defaultLanguage )

  let world = $state( `` )
  let knownWorlds = $state.raw<string[]>([])
  let list = $state.raw<undefined | Promise<unknown> | LoadFailure | LoadedScans>()
  let moreLoading = $state.raw<Promise<unknown> | null>( null )
  let isMoreFailed = $state( false )
  let openScan = $state.raw<CactuSatelliteScan | null>( null )
  let notice = $state<Notice | null>( null )
  let linkedScanId = ``

  const access = $derived.by<Access>( () => {
    if (auth.isUnreachable) return `unreachable`
    if (auth.session === undefined) return `checking`
    if (!auth.session) return `guest`

    return auth.can( `satellite.scans.read` ) ? `granted` : `noAccess`
  } )

  const loaded = $derived( !list || typeof list !== `object` || list instanceof Promise ? null : list )
  const isNoAccess = $derived( access === `noAccess` || list === `noAccess` )
  const openWorldScans = $derived( loaded?.scans.filter( scan => scan.world === openScan?.world ) ?? [] )
  const openIndex = $derived( openWorldScans.findIndex( scan => scan.id === openScan?.id ) )
  const olderScan = $derived( openIndex < 0 ? undefined : openWorldScans[ openIndex + 1 ] )
  const newerScan = $derived( openIndex < 1 ? undefined : openWorldScans[ openIndex - 1 ] )

  onMount( () => {
    world = new URLSearchParams( location.search ).get( WORLD_PARAM ) ?? ``
    knownWorlds = world ? [ world ] : []
    linkedScanId = location.hash.slice( 1 )
  } )

  $effect( () => {
    const chosenWorld = world

    if (access !== `granted`) {
      list = undefined
      return
    }

    untrack( () => loadFirstPage( chosenWorld ) )
  } )

  $effect( () => {
    if (access !== `granted` || !linkedScanId) return

    const scanId = linkedScanId
    linkedScanId = ``

    loadCactuSatelliteScan( scanId ).then( openDetails, (error:unknown) => {
      notice = error instanceof CactuError && error.status === 404 ? `scanGone` : `linkFailed`
      history.replaceState( null, ``, location.pathname + location.search )
    } )
  } )

  $effect( () => {
    const url = new URL( location.href )

    if (world) url.searchParams.set( WORLD_PARAM, world )
    else url.searchParams.delete( WORLD_PARAM )

    history.replaceState( null, ``, url )
  } )

  function loadFirstPage( chosenWorld:string ) {
    const loading:Promise<unknown> = loadCactuSatelliteScans({ world:chosenWorld || undefined, limit:PAGE_SIZE }).then( scans => {
      if (list !== loading) return

      list = { scans, hasMore:scans.length === PAGE_SIZE }
      rememberWorlds( scans )
    }, (error:unknown) => {
      if (list === loading) list = findFailure( error )
    } )

    list = loading
    isMoreFailed = false
  }

  function loadMore() {
    const shown = loaded
    if (!shown || moreLoading) return

    isMoreFailed = false
    moreLoading = loadCactuSatelliteScans({ world:world || undefined, after:shown.scans.at( -1 ), limit:PAGE_SIZE })
      .then( scans => {
        if (list !== shown) return

        list = { scans:[ ...shown.scans, ...scans ], hasMore:scans.length === PAGE_SIZE }
        rememberWorlds( scans )
      }, () => {
        isMoreFailed = true
      } )
      .finally( () => moreLoading = null )
  }

  /** A 401 means the session ended: the page then asks to log in again */
  function findFailure( error:unknown ): LoadFailure {
    if (!(error instanceof CactuError)) return `failed`
    if (error.status === 401) auth.setSession( null )

    return error.status === 403 ? `noAccess` : `failed`
  }

  function rememberWorlds( scans:CactuSatelliteScan[] ) {
    const worlds = new Set([ ...knownWorlds, ...scans.map( scan => scan.world ) ])
    if (worlds.size !== knownWorlds.length) knownWorlds = [ ...worlds ].sort()
  }

  function openDetails( scan:CactuSatelliteScan ) {
    openScan = scan
    notice = null
    history.replaceState( null, ``, `#${scan.id}` )
  }

  function closeDetails() {
    openScan = null
    history.replaceState( null, ``, location.pathname + location.search )
  }

  function changeScan( changed:CactuSatelliteScan ) {
    if (loaded) list = { ...loaded, scans:loaded.scans.map( scan => scan.id === changed.id ? changed : scan ) }
    openScan = changed
  }

  function removeScan( scanId:string, removalNotice:Notice ) {
    if (loaded) list = { ...loaded, scans:loaded.scans.filter( scan => scan.id !== scanId ) }

    closeDetails()
    notice = removalNotice
  }
</script>

<BandHeader>
  <h1 class={classes.name}>{t( `headings.title` )}</h1>

  <p class={classes.status}>
    <span class={classes.dot}></span>

    <span class={classes.statusLine}>
      {#if access === `guest`}
        {t( `phrases.guestShort` )}
      {:else if isNoAccess}
        {t( `phrases.noAccessShort` )}
      {:else if loaded}
        <b>{numberFormat.format( loaded.scans.length )}</b> {t( `labels.scanCount`, { count:loaded.scans.length } )}
        {#if loaded.hasMore}<span class={classes.statusNote}>{t( `labels.olderToLoad` )}</span>{/if}
      {:else if access === `checking`}
        {t( `phrases.checking` )}
      {:else}
        {t( `phrases.loading` )}
      {/if}
    </span>
  </p>
</BandHeader>

<section class={classes.scans} aria-label={t( `headings.scans` )}>
  {#if notice}<p class={classes.notice} role="status">{t( `phrases.${notice}` )}</p>{/if}

  {#if access === `guest`}
    <div class={classes.gate}>
      <p>{t( `phrases.guest` )}</p>
      <Button icon="login" commandfor={LOGIN_DIALOG_ID} command="show-modal">{t( `actions.login` )}</Button>
    </div>
  {:else if isNoAccess}
    <p class={classes.gate}>{t( `phrases.noAccess` )}</p>
  {:else if access === `unreachable`}
    <p class={classes.gate}>{t( `phrases.unreachable` )}</p>
  {:else if access === `granted`}
    {#if knownWorlds.length > 1 || world}
      <div class={classes.worlds} role="group" aria-label={t( `headings.worlds` )}>
        <Chip size="normal" isCurrent={!world} onclick={() => world = ``}>{t( `labels.allWorlds` )}</Chip>
        {#each knownWorlds as name (name)}
          <Chip size="normal" isCurrent={name === world} onclick={() => world = name}>{name}</Chip>
        {/each}
      </div>
    {/if}

    {#if list === `failed`}
      <div class={classes.gate}>
        <p>{t( `phrases.loadFailed` )}</p>
        <Button variant="quiet" onclick={() => loadFirstPage( world )}>{t( `actions.retry` )}</Button>
      </div>
    {:else if loaded}
      {#if !loaded.scans.length}<p class={classes.empty}>{t( `phrases.empty` )}</p>{/if}

      <ScanList scans={loaded.scans} onOpen={openDetails} />

      {#if loaded.hasMore}
        <div class={classes.more}>
          <Button variant="quiet" disabled={!!moreLoading} onclick={loadMore}>{t( moreLoading ? `phrases.loading` : `actions.loadMore` )}</Button>
          {#if isMoreFailed}<p class={classes.moreFailed} role="alert">{t( `phrases.moreFailed` )}</p>{/if}
        </div>
      {/if}
    {:else}
      <p class={classes.empty}>{t( `phrases.loading` )}</p>
    {/if}
  {:else}
    <p class={classes.empty}>{t( `phrases.checking` )}</p>
  {/if}
</section>

<ScanViewer
  scan={openScan}
  {olderScan}
  {newerScan}
  canManage={auth.can( `satellite.scans.manage` )}
  onOpen={openDetails}
  onClose={closeDetails}
  onChange={changeScan}
  onDelete={scanId => removeScan( scanId, `scanDeleted` )}
  onGone={scanId => removeScan( scanId, `scanGone` )}
/>
