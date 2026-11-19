<script lang="ts">
  import { onMount } from "svelte"
  import { createTranslator, defaultLanguage } from "@fet/translation"
  import { BandHeader } from "@fet/band"
  import { createMannequins } from "./mannequins"
  import { ALL_CATEGORIES, CATALOG_SOURCE, CATALOG_URL, countCategories, filterHeads, loadCatalog, type Catalog, type Head } from "./catalog"
  import translation from "./_translation"
  import HeadsToolbar from "./HeadsToolbar.svelte"
  import classes from "./HeadsCatalog.module.css"
  import HeadGrid from "./HeadGrid.svelte"
  import HeadDetails from "./HeadDetails.svelte"
  import type { WorldCharacter } from "@fet/pixelWorld"

  /*
    The search lives in the URL (`?q=`, `?category=`, `?full`), the open head in its hash (`#<id>`), so both survive a refresh
    and travel with links; `?catalog=<url>` loads another catalog
  */

  const PARAMS = { query:`q`, category:`category`, fullOnly:`full`, catalog:`catalog` }
  const SEARCH_DELAY_MS = 150

  const t = createTranslator( translation )
  const numberFormat = new Intl.NumberFormat( defaultLanguage )
  const mannequins = Promise.withResolvers<WorldCharacter[]>()

  let catalog = $state.raw<Catalog | null | Promise<Catalog>>()
  let typedQuery = $state( `` )
  let query = $state( `` )
  let category = $state( ALL_CATEGORIES )
  let isFullOnly = $state( false )
  let openHead = $state.raw<Head | null>( null )
  let browsedHeads = $state.raw<Head[]>([])

  const loaded = $derived( catalog instanceof Promise ? undefined : catalog )
  const results = $derived( loaded ? filterHeads( loaded.heads, { query, category, isFullOnly } ) : [] )
  const categories = $derived( loaded ? countCategories( loaded.heads, isFullOnly ) : [] )
  const fullCount = $derived( loaded?.heads.filter( head => head.hasBody ).length ?? 0 )
  const isFiltered = $derived( Boolean( query.trim() || category || isFullOnly ) )

  onMount( () => {
    const params = new URLSearchParams( location.search )
    const loading = loadCatalog( params.get( PARAMS.catalog ) ?? CATALOG_URL )

    typedQuery = query = params.get( PARAMS.query ) ?? ``
    category = params.get( PARAMS.category ) ?? ALL_CATEGORIES
    isFullOnly = params.has( PARAMS.fullOnly )
    catalog = loading

    loading.then( showCatalog, () => {
      catalog = null
      mannequins.resolve([])
    } )
  } )

  $effect( () => {
    const typed = typedQuery
    const timeout = setTimeout( () => query = typed, SEARCH_DELAY_MS )

    return () => clearTimeout( timeout )
  } )

  // The search goes into the URL once the catalog is there (before that, the URL is where it comes from)
  $effect( () => {
    if (!loaded) return

    const url = new URL( location.href )

    const setParam = (name:string, value:string | null) => {
      if (value === null) url.searchParams.delete( name )
      else url.searchParams.set( name, value )
    }

    setParam( PARAMS.query, query.trim() || null )
    setParam( PARAMS.category, category || null )
    setParam( PARAMS.fullOnly, isFullOnly ? `` : null )
    history.replaceState( null, ``, url )
  } )

  /** Without the full skins index, mannequins wear humans' skins */
  function showCatalog( loadedCatalog:Catalog ) {
    const { heads, hasFullSkins } = loadedCatalog
    const linkedId = Number( location.hash.slice( 1 ) )
    const linkedHead = linkedId ? heads.find( head => head.id === linkedId ) : undefined
    const fullSkins = heads.filter( head => head.hasBody )
    const mannequinHeads = fullSkins.length ? fullSkins : heads.filter( head => head.category === `Humans` )
    const mannequinCount = Math.max( 3, Math.min( 8, Math.floor( innerWidth / 220 ) ) )

    catalog = loadedCatalog
    if (!hasFullSkins) isFullOnly = false
    if (linkedHead) openDetails( linkedHead, results )

    createMannequins( mannequinHeads, mannequinCount, head => openDetails( head ) ).then( mannequins.resolve, () => mannequins.resolve([]) )
  }

  /** `browsed`: the heads the arrows step through, the head among them */
  function openDetails( head:Head, browsed:Head[] = [] ) {
    openHead = head
    browsedHeads = browsed
    history.replaceState( null, ``, `#${head.id}` )
  }

  function browse( step:number ) {
    const index = browsedHeads.indexOf( openHead! )
    const next = browsedHeads[ (index + step + browsedHeads.length) % browsedHeads.length ]
    if (next) openDetails( next, browsedHeads )
  }

  function closeDetails() {
    openHead = null
    browsedHeads = []
    history.replaceState( null, ``, location.pathname + location.search )
  }

  function searchFor( text:string ) {
    closeDetails()
    typedQuery = query = text
    category = ALL_CATEGORIES
  }
</script>

<BandHeader guests={mannequins.promise}>
  <h1 class={classes.name}>{t( `headings.title` )}</h1>

  <p class={classes.status}>
    <span class={classes.dot}></span>

    <span>
      {#if loaded && isFiltered}
        <span class={classes.statusLine}>{t( `labels.found` )} <b>{numberFormat.format( results.length )}</b></span>
      {:else if loaded}
        <span class={classes.statusLine}><b>{numberFormat.format( loaded.heads.length )}</b> {t( `labels.headCount`, { count:loaded.heads.length } )}</span>
        {#if fullCount}<span class={classes.statusLine}>{t( `labels.withBody`, { count:fullCount } )}</span>{/if}
      {:else if catalog === null}
        <span>{t( `phrases.loadFailed` )}</span>
      {:else}
        <span class={classes.statusLine}>{t( `phrases.loading` )}</span>
      {/if}
    </span>
  </p>
</BandHeader>

<HeadsToolbar bind:typedQuery bind:category bind:isFullOnly {categories} hasFullSkins={loaded?.hasFullSkins ?? false} />

<section class={classes.catalog} aria-label={t( `headings.catalog` )}>
  <p class={classes.credits}>
    <span>{t( `phrases.catalogCredit` )} <a href={CATALOG_SOURCE.url} target="_blank" rel="noopener">{CATALOG_SOURCE.name}</a> {t( `phrases.catalogCreditNote` )}</span>
    <span>{t( `phrases.skinsCredit` )}</span>
  </p>

  {#if loaded && !results.length}
    <p class={classes.empty}>{t( `phrases.noResults` )}</p>
  {/if}

  {#key results}
    <HeadGrid heads={results} onOpen={head => openDetails( head, results )} />
  {/key}
</section>

<HeadDetails head={openHead} onClose={closeDetails} onSearch={searchFor} onBrowse={browsedHeads.length > 1 ? browse : undefined} />
