<script lang="ts">
  import { onMount, tick } from "svelte"
  import { createDragDrop, findSlotIndex, measureLayoutBox, type Landing, type Point } from "@lib/dragDrop"
  import { createTranslator } from "@fet/translation"
  import { getJamPhase } from "@fet/cactuJam"
  import { loadCactuJamUserComments, loadCactuJamUserVotes, saveCactuJamUserComment, saveCactuJamUserVotes, type CactuJamGame, type CactuJamUserComments, type CactuJamVotingOpenUntil, type GameId } from "@fet/backends/cactu"
  import { auth } from "@fet/auth"
  import { findRating, getTierKey, measureProgress, placeGame, type Votes } from "./votes"
  import translation from "./_translation"
  import classes from "./VotingBoard.module.css"
  import VotesOverview from "./VotesOverview.svelte"
  import SourceList from "./SourceList.svelte"
  import Guide, { type GuideMode, type SaveStatus } from "./Guide.svelte"
  import GameCard from "./GameCard.svelte"
  import CategoryTable, { type TierEntry } from "./CategoryTable.svelte"
  import type { JamCategory } from "./categories"

  /** A category's row */
  type TierPlace = { categoryId: string, rating: number }

  /** The user's vote and comments, as loaded and then changed on this page */
  type UserVote = { votes: Votes, comments: CactuJamUserComments }

  /** A game picked up: from the source list (`from` null) or from a category's row */
  type DragItem = { gameId: GameId, from: null | TierPlace }

  /**
   * The drag as the board shows it: the slot where the game would land (before the game `beforeId`, or at the row's end), and
   * what lies under it: a row that takes it, the list taking it back, or a row that refuses it
   */
  type Drag = DragItem & {
    slot: null | (TierPlace & { beforeId: null | GameId })
    over: null | `tier` | `source`
    blocked: null | TierPlace
  }

  /**
   * The voting in the jam `jamNumber`: the instruction, the source list of games and the categories' tables, with a game's card over the
   * instruction. A logged in user votes by dragging games between them, or with the card's buttons; every change is saved at
   * once. The drag rules: a game from the list is copied into a row, a game inside a category moves between its rows (never
   * into another category), and a game dragged from a row back over the list leaves the category. `isVoting` is the server's
   * view when the page was rendered (it may be cached); the board checks the clock against `votingOpenUntil` again and
   * closes at its deadline, if it has one
   */
  let { jamNumber, games, categories, votingOpenUntil, isVoting }:{
    jamNumber: number
    games: CactuJamGame[]
    categories: JamCategory[]
    votingOpenUntil: CactuJamVotingOpenUntil
    isVoting: boolean
  } = $props()

  /** How long the comment waits for more typing before it is saved, in ms */
  const COMMENT_SAVE_DELAY = 800

  /** Votes of no one: the tables of a guest, or before the vote has loaded */
  const NO_VOTES:Votes = {}

  /** `setTimeout` can't wait longer than 2³¹ − 1 ms (about 24.8 days) */
  const MAX_TIMEOUT_MS = 2 ** 31 - 1

  /** The slot where a dragged game would land, among a row's games */
  const SLOT_ENTRY:TierEntry = { kind:`slot` }

  /** On narrow screens the list is a sideways strip (SourceList.module.css) */
  const STRIP_QUERY = `(max-width: 820px)`

  const t = createTranslator( translation )

  const gameIds = $derived( games.map( game => game.id ) )
  const categoryIds = $derived( categories.map( category => category.id ) )
  const gamesById = $derived( new Map( games.map( game => [ game.id, game ] ) ) )

  let userVote = $state<undefined | null | Promise<unknown> | UserVote>()
  let now = $state<null | number>( null )
  let openGameId = $state<null | GameId>( null )
  let drag = $state<null | Drag>( null )
  let hint = $state<null | { text: string, at: Point }>( null )
  let saveStatus = $state<SaveStatus>( null )
  let board = $state<HTMLElement>()

  let saving = Promise.resolve()
  const pendingComments = new Map<GameId, { timeout: number, comment: string }>()

  const loaded = $derived( isLoaded( userVote ) ? userVote : null )
  const votes = $derived( loaded?.votes ?? NO_VOTES )
  const isVotingNow = $derived( now === null ? isVoting : getJamPhase( votingOpenUntil, now ).isVoting )
  const progress = $derived( measureProgress( votes, categoryIds, gameIds ) )
  const mode = $derived<GuideMode>( findMode( isVotingNow, auth.session, auth.can( `gamejams.vote` ), userVote, auth.isUnreachable ) )
  const canVote = $derived( mode === `voter` )
  const openGame = $derived( openGameId ? gamesById.get( openGameId ) ?? null : null )

  // The vote and the comments load with a community member's session (null: they failed to); otherwise the tables are empty
  $effect( () => {
    let isCurrent = true

    if (!auth.session || !auth.can( `gamejams.vote` )) {
      userVote = undefined
      return
    }

    userVote = Promise.all([ loadCactuJamUserVotes( jamNumber ), loadCactuJamUserComments( jamNumber ) ]).then( ([ votes, comments ]) => {
      if (isCurrent) userVote = { votes, comments }
    }, () => {
      if (isCurrent) userVote = null
    } )

    return () => isCurrent = false
  } )

  onMount( () => {
    const strip = matchMedia( STRIP_QUERY )
    const dragDrop = createDragDrop<DragItem>( board!, {
      pick: pickGame,
      canStart: (item, distance) => !(item.from === null && strip.matches && Math.abs( distance.x ) > Math.abs( distance.y )),
      onStart: startDrag,
      onMove: moveDrag,
      onEnd: endDrag,
      classes: { ghost:classes.ghost, landing:classes.isLanding, landed:classes.isLanded },
      getScrollArea: () => ({ top:0, bottom:strip.matches ? findStripTop() : innerHeight }),
    } )

    // The page may be a cached copy: the clock decides, and the board closes when the deadline passes while it is open
    const { msLeft } = getJamPhase( votingOpenUntil )
    const deadlineTimeout = msLeft !== null && msLeft > 0 && msLeft < MAX_TIMEOUT_MS ? window.setTimeout( () => now = Date.now(), msLeft ) : 0

    now = Date.now()
    addEventListener( `pagehide`, flushComments )

    return () => {
      dragDrop.destroy()
      clearTimeout( deadlineTimeout )
      removeEventListener( `pagehide`, flushComments )
    }
  } )

  /** The games voted into a row, left to right (only the list's games) */
  function listPlaced( categoryId:string, rating:number ) {
    return (votes[ categoryId ]?.[ getTierKey( rating ) ] ?? []).map( id => gamesById.get( id ) ).filter( game => game !== undefined )
  }

  /** On narrow screens the games strip (with the tab bar below it) covers the window's bottom: the page shows above its top */
  function findStripTop() {
    return board?.querySelector( `[data-source]` )?.getBoundingClientRect().top ?? innerHeight
  }

  /** A row's places as shown: its games without the one being dragged out of it, and the slot where it would land */
  function listTier( categoryId:string, rating:number ) {
    const isDraggedFromHere = drag?.from?.categoryId === categoryId
    const games = listPlaced( categoryId, rating ).filter( game => !(isDraggedFromHere && game.id === drag?.gameId) )
    const entries = games.map<TierEntry>( game => ({ kind:`game`, game }) )
    const slot = drag?.slot
    if (slot?.categoryId !== categoryId || slot.rating !== rating) return entries

    const index = slot.beforeId === null ? -1 : games.findIndex( game => game.id === slot.beforeId )
    return index === -1 ? [ ...entries, SLOT_ENTRY ] : entries.toSpliced( index, 0, SLOT_ENTRY )
  }

  /** What a press picks up: a game of the list or of a row, only for a voter */
  function pickGame( target:Element ) {
    const element = target.closest<HTMLElement>( `[data-game]` )
    const picture = element?.querySelector<HTMLElement>( `[data-picture]` )
    const gameId = readGameId( element )
    if (!canVote || !gameId || !picture) return null

    return { item:{ gameId, from:readTierPlace( picture.closest( `[data-tier]` ) ) }, picture }
  }

  /** From the list a new slot opens where the game would land; from a row, its own place becomes the slot */
  function startDrag( item:DragItem ) {
    const placed = !item.from ? [] : listPlaced( item.from.categoryId, item.from.rating ).map( game => game.id )
    const beforeId = placed[ placed.indexOf( item.gameId ) + 1 ] ?? null

    drag = { ...item, slot:item.from && { ...item.from, beforeId }, over:null, blocked:null }
  }

  /**
   * Under the pointer: the list takes a placed game back; a row takes the game, or refuses it (the game is already in the
   * category, or it is another category's), and says why. Over nothing, a new game's slot closes, and a placed game's stays,
   * so dropping there puts it back
   */
  function moveDrag( item:DragItem, under:null | Element, pointer:Point ) {
    if (!drag) return

    const tier = under?.closest<HTMLElement>( `[data-tier]` ) ?? null
    const place = readTierPlace( tier )
    const isOverSource = Boolean( item.from && under?.closest( `[data-source]` ) )

    if (isOverSource || !place) {
      updateDrag({ over:isOverSource ? `source` : null, blocked:null, slot:item.from ? drag.slot : null })
      hint = null
      return
    }

    const isAllowed = item.from ? place.categoryId === item.from.categoryId : findRating( votes, place.categoryId, item.gameId ) === null

    if (!isAllowed) {
      updateDrag({ over:null, blocked:place, slot:item.from ? drag.slot : null })
      hint = { text:t( item.from ? `phrases.sameCategory` : `phrases.alreadyRated` ), at:pointer }
      return
    }

    const tiles = [ ...tier!.querySelectorAll<HTMLElement>( `[data-game]` ) ]
    const index = findSlotIndex( tiles.map( measureLayoutBox ), pointer )

    updateDrag({ over:`tier`, blocked:null, slot:{ ...place, beforeId:readGameId( tiles[ index ] ) } })
    hint = null
  }

  /** Dropped on a row, the game lands in its slot; on the list, it leaves its category; anywhere else it goes back */
  async function endDrag( item:DragItem, isDropped:boolean ): Promise<Landing> {
    const ended = drag

    drag = null
    hint = null

    if (isDropped && ended?.over === `tier` && ended.slot) {
      const { categoryId, rating, beforeId } = ended.slot

      changeVotes( placeGame( votes, item.gameId, categoryId, rating, beforeId ) )
      await tick()
      return findLanding( item.gameId, { categoryId, rating } )
    }

    if (isDropped && ended?.over === `source` && item.from) changeVotes( placeGame( votes, item.gameId, item.from.categoryId, null ) )

    await tick()
    return ended?.over !== `source` && item.from ? findLanding( item.gameId, item.from ) : findLanding( item.gameId, null )
  }

  /** The drag's state changes only where it differs, so the rows don't re-render on every move */
  function updateDrag( change:Pick<Drag, `over` | `blocked` | `slot`> ) {
    if (!drag) return

    if (drag.over !== change.over) drag.over = change.over
    if (!isSamePlace( drag.blocked, change.blocked )) drag.blocked = change.blocked
    if (!isSamePlace( drag.slot, change.slot ) || drag.slot?.beforeId !== change.slot?.beforeId) drag.slot = change.slot
  }

  /** Where the ghost goes: onto the game in its row, or, back in the list, into its thumbnail, fading */
  function findLanding( gameId:GameId, place:null | TierPlace ): Landing {
    const game = CSS.escape( gameId )
    const tier = place ? `[data-tier][data-category="${CSS.escape( place.categoryId )}"][data-rating="${place.rating}"]` : `[data-source]`
    const element = board?.querySelector<HTMLElement>( `${tier} [data-game="${game}"] [data-picture]` )

    return element ? { element, isFading:!place } : null
  }

  /** The votes change: shown at once, saved in order */
  function changeVotes( changed:Votes ) {
    if (!loaded) return

    loaded.votes = changed

    const snapshot = $state.snapshot( loaded.votes )

    saving = saving.then( () => saveCactuJamUserVotes( jamNumber, snapshot ) ).then( markSaved, markFailed )
  }

  /** A click on the card's rating: the game gets it, or, pressed again, loses its vote in the category */
  function rate( categoryId:string, rating:number ) {
    if (!openGameId) return

    const current = findRating( votes, categoryId, openGameId )
    changeVotes( placeGame( votes, openGameId, categoryId, current === rating ? null : rating ) )
  }

  /** The comment is saved once the typing pauses, every game's on its own */
  function changeComment( comment:string ) {
    const gameId = openGameId
    if (!gameId || !loaded) return

    loaded.comments[ gameId ] = comment

    clearTimeout( pendingComments.get( gameId )?.timeout )
    pendingComments.set( gameId, { comment, timeout:window.setTimeout( () => saveComment( gameId ), COMMENT_SAVE_DELAY ) } )
  }

  function saveComment( gameId:GameId, isPageClosing = false ) {
    const pending = pendingComments.get( gameId )
    if (!pending) return

    clearTimeout( pending.timeout )
    pendingComments.delete( gameId )
    saveCactuJamUserComment( jamNumber, gameId, pending.comment, { keepalive:isPageClosing } ).then( markSaved, markFailed )
  }

  /** Leaving the page, the comments still waiting for the typing to pause are sent at once */
  function flushComments() {
    for (const gameId of pendingComments.keys()) saveComment( gameId, true )
  }

  /** A click on a game opens its card; on the open game, closes it */
  function toggleCard( gameId:GameId ) {
    openGameId = openGameId === gameId ? null : gameId
  }

  /**
   * A click outside the card closes it. A click on a game is left to the game's button (it opens that game's card instead),
   * and the click ending a drag never gets here (the drag engine swallows it). The click's path is read as it was dispatched,
   * as the clicked element may be re-rendered by then
   */
  function closeOnOutsideClick( event:MouseEvent ) {
    if (!openGameId) return

    const isInside = event.composedPath().some( element => element instanceof Element && element.matches( `[data-game], [data-game-card]` ) )
    if (!isInside) openGameId = null
  }

  /** Escape closes the card, unless it cancelled a drag; in the comment it only leaves the field (a second one closes) */
  function closeOnEscape( event:KeyboardEvent ) {
    if (event.key !== `Escape` || event.defaultPrevented) return
    if (event.target instanceof HTMLTextAreaElement) return event.target.blur()

    openGameId = null
  }

  function markSaved() {
    saveStatus = { savedAt:new Date() }
  }

  function markFailed() {
    saveStatus = `failed`
  }

  function findMode( isOpen:boolean, session:typeof auth.session, isMember:boolean, vote:typeof userVote, isUnreachable:boolean ): GuideMode {
    if (!isOpen) return `ended`
    if (session === null) return `guest`
    if (session && !isMember) return `nonMember`
    if (vote === null || isUnreachable) return `failed`

    return session && isLoaded( vote ) ? `voter` : `loading`
  }

  // A type predicate can't be inferred here (`instanceof Promise` doesn't narrow `Promise<unknown>` out of the union)
  function isLoaded( vote:typeof userVote ): vote is UserVote {
    return vote !== undefined && vote !== null && !(vote instanceof Promise)
  }

  /** The id of the game a tile or row shows (its `data-game`), or null for anything else */
  function readGameId( element:null | undefined | HTMLElement ) {
    return (element?.dataset.game ?? null) as null | GameId
  }

  function readTierPlace( element:null | Element ) {
    if (!(element instanceof HTMLElement) || !element.dataset.category) return null
    return { categoryId:element.dataset.category, rating:Number( element.dataset.rating ) }
  }

  function isSamePlace( a:null | TierPlace, b:null | TierPlace ) {
    return a?.categoryId === b?.categoryId && a?.rating === b?.rating
  }
</script>

{#snippet managerTools()}
  <VotesOverview {jamNumber} {games} {categories} />
{/snippet}

<svelte:window onkeydown={closeOnEscape} />
<svelte:document onclick={closeOnOutsideClick} />

<div class={[ classes.voting, drag && classes.isDragging ]} bind:this={board}>
  <Guide {mode} {progress} categoryCount={categories.length} {saveStatus} isCovered={Boolean( openGame )} tools={auth.can( `gamejams.manage` ) ? managerTools : undefined} />

  <SourceList
    {games}
    {categoryIds}
    ratedIn={progress.byGame}
    {openGameId}
    {canVote}
    isDraggingPlaced={Boolean( drag?.from )}
    isRemoving={drag?.over === `source`}
    onOpen={toggleCard}
  />

  <div class={classes.categories}>
    {#each categories as category (category.id)}
      <CategoryTable
        {category}
        entries={Object.fromEntries( category.tiers.map( tier => [ tier.rating, listTier( category.id, tier.rating ) ] ) )}
        gameCount={games.length}
        ratedCount={progress.byCategory[ category.id ] ?? 0}
        {openGameId}
        {canVote}
        over={drag?.over === `tier` && drag.slot?.categoryId === category.id ? drag.slot.rating : null}
        blocked={drag?.blocked?.categoryId === category.id ? drag.blocked.rating : null}
        onOpen={toggleCard}
      />
    {/each}
  </div>

  <GameCard
    game={openGame}
    {categories}
    {votes}
    {mode}
    comment={openGameId ? loaded?.comments[ openGameId ] ?? `` : ``}
    onRate={rate}
    onComment={changeComment}
    onClose={() => openGameId = null}
  />

  {#if hint}
    <p class={classes.hint} style:translate="{hint.at.x}px {hint.at.y}px" aria-hidden="true">{hint.text}</p>
  {/if}
</div>
