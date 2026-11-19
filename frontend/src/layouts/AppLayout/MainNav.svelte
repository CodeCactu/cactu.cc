<script lang="ts">
  import { onMount } from "svelte"
  import { createTranslator } from "@fet/translation"
  import { Icon, LiveDot, type IconName } from "@fet/icons"
  import { shownCharacter } from "@fet/characters"
  import { getJamPhase } from "@fet/cactuJam"
  import translation, { type AppLayoutTranslation } from "./_translation"
  import classes from "./MainNav.module.css"
  import type { CactuJamVotingOpenUntil } from "@fet/backends/cactu"

  /**
   * A page of the site: its name (its text in `nav.pages`), its icon, its address (a page without one is still to come), and
   * whether something is happening on it now (a small pulsing light)
   */
  type NavPage = { name: keyof AppLayoutTranslation[`nav`][`pages`], icon: IconName, path?: string, isLive?: boolean }

  /** `jamVotingOpenUntil`: the running edition's, as the server rendered the page (`false` with none, or without the backend) */
  let { currentPath, jamVotingOpenUntil }:{
    currentPath: string
    jamVotingOpenUntil: CactuJamVotingOpenUntil
  } = $props()

  const MAX_TIMEOUT_MS = 2 ** 31 - 1

  const t = createTranslator( translation )
  const id = $props.id()

  let now = $state( Date.now() )

  // The jam is live while its edition is voted on. The page may be a cached copy, so the light follows the clock, and goes out
  // when the voting ends while the page is open
  const isJamLive = $derived( getJamPhase( jamVotingOpenUntil, now ).isVoting )

  const navPages = $derived<NavPage[]>([
    { name:`home`, icon:`home`, path:`/` },
    { name:`cactuJam`, icon:`gamepad`, path:`/cactu-jam`, isLive:isJamLive },
    { name:`wiki`, icon:`book` },
    { name:`minecraft`, icon:`cube` },
  ])

  const openPages = $derived( navPages.filter( page => page.path ) )
  const soonPages = $derived( navPages.filter( page => !page.path ) )

  onMount( () => {
    const { msLeft } = getJamPhase( jamVotingOpenUntil )
    if (msLeft === null || msLeft <= 0 || msLeft >= MAX_TIMEOUT_MS) return

    const deadlineTimeout = setTimeout( () => now = Date.now(), msLeft )
    return () => clearTimeout( deadlineTimeout )
  } )
</script>

<nav class={classes.mainNav} aria-label={t( `nav.label` )} data-frame="nav">
  <span class={classes.heading} id="{id}-pages">{t( `nav.pagesHeading` )}</span>
  <ul class={classes.list} aria-labelledby="{id}-pages">
    {#each openPages as page (page.name)}
      {@const isCurrent = page.path === currentPath}
      <li>
        <a class={[ classes.item, isCurrent && classes.isCurrent ]} href={shownCharacter.linkTo( page.path! )} aria-current={isCurrent ? `page` : undefined}>
          <Icon name={page.icon} /><span>{t( `nav.pages.${page.name}` )}</span>
          {#if page.isLive}<LiveDot label={t( `nav.live` )} size={7} class={classes.live} />{/if}
        </a>
      </li>
    {/each}
  </ul>

  <span class={classes.heading} id="{id}-soon">{t( `nav.soonHeading` )}</span>
  <ul class={[ classes.list, classes.isSoonList ]} aria-labelledby="{id}-soon">
    {#each soonPages as page (page.name)}
      <li><span class={[ classes.item, classes.isSoon ]}><Icon name={page.icon} /><span>{t( `nav.pages.${page.name}` )}</span></span></li>
    {/each}
  </ul>
</nav>
