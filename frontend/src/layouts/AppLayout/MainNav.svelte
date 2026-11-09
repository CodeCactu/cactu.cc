<script lang="ts">
  import { createTranslator } from "@fet/translation"
  import { Icon, type IconName } from "@fet/icons"
  import { shownCharacter } from "@fet/characters"
  import translation, { type AppLayoutTranslation } from "./_translation"
  import classes from "./MainNav.module.css"

  /** A page of the site: its name (its text in `pages`), its icon, and its address; a page without one is still to come */
  type NavPage = { name: keyof AppLayoutTranslation[`pages`], icon: IconName, path?: string }

  let { currentPath }:{ currentPath: string } = $props()

  const t = createTranslator( translation )
  const id = $props.id()

  const NAV_PAGES:NavPage[] = [
    { name:`home`, icon:`home`, path:`/` },
    { name:`cactuJam`, icon:`gamepad` },
    { name:`wiki`, icon:`book` },
    { name:`minecraft`, icon:`cube` },
  ]

  const openPages = NAV_PAGES.filter( page => page.path )
  const soonPages = NAV_PAGES.filter( page => !page.path )
</script>

<nav class={classes.mainNav} aria-label={t( `navigation` )} data-frame="nav">
  <span class={classes.heading} id="{id}-pages">{t( `pagesHeading` )}</span>
  <ul class={classes.list} aria-labelledby="{id}-pages">
    {#each openPages as page (page.name)}
      {@const isCurrent = page.path === currentPath}
      <li>
        <a class={[ classes.item, isCurrent && classes.isCurrent ]} href={shownCharacter.linkTo( page.path! )} aria-current={isCurrent ? `page` : undefined}>
          <Icon name={page.icon} /><span>{t( `pages.${page.name}` )}</span>
        </a>
      </li>
    {/each}
  </ul>

  <span class={classes.heading} id="{id}-soon">{t( `soonHeading` )}</span>
  <ul class={[ classes.list, classes.isSoonList ]} aria-labelledby="{id}-soon">
    {#each soonPages as page (page.name)}
      <li><span class={[ classes.item, classes.isSoon ]}><Icon name={page.icon} /><span>{t( `pages.${page.name}` )}</span></span></li>
    {/each}
  </ul>
</nav>
