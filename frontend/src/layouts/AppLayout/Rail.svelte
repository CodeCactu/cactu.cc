<script lang="ts">
  import { shownCharacter } from "@fet/characters"
  import { BRAND } from "@fet/brand"
  import { RailAccount } from "@fet/auth"
  import classes from "./Rail.module.css"
  import MainNav from "./MainNav.svelte"
  import type { CactuJamVotingOpenUntil } from "@fet/backends/cactu"

  let { currentPath, jamVotingOpenUntil }:{
    currentPath: string
    jamVotingOpenUntil: CactuJamVotingOpenUntil
  } = $props()

  let signetScale = $state( 1 )

  // The signet shrinks to its compact size over the first px of scrolling (the wordmark and the sky scroll away by
  // themselves). It follows the scroll position, not a timer, so however fast the page moves the logo never lags
  $effect( () => {
    let isQueued = false

    const fold = () => {
      const progress = Math.min( 1, Math.max( 0, scrollY / BRAND.foldDistance ) )

      isQueued = false
      signetScale = 1 - (1 - BRAND.signet.compactHeight / BRAND.signet.height) * progress
    }
    const queueFold = () => {
      if (isQueued) return

      isQueued = true
      requestAnimationFrame( fold )
    }

    fold()
    addEventListener( `scroll`, queueFold, { passive:true } )
    addEventListener( `resize`, queueFold )

    return () => {
      removeEventListener( `scroll`, queueFold )
      removeEventListener( `resize`, queueFold )
    }
  } )
</script>

<div class={classes.rail}>
  <a class={classes.signet} href={shownCharacter.linkTo( `/` )} tabindex="-1" aria-hidden="true" data-frame="signet">
    <img src={BRAND.signet.src} alt="" style:scale={signetScale} />
  </a>

  <MainNav {currentPath} {jamVotingOpenUntil} />
  <RailAccount class={classes.account} />
</div>
