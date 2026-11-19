<script lang="ts">
  import { onMount } from "svelte"
  import { createTranslator } from "@fet/translation"
  import { Button } from "@fet/controls"
  import { auth, describeLoginFailure, isLoginMethod, LOGIN_DIALOG_ID, type LoginFailure } from "@fet/auth"
  import translation from "./_translation"
  import classes from "./LoginCallback.module.css"

  const t = createTranslator( translation )

  let attempt = $state<undefined | null | Promise<void> | LoginFailure>( undefined )

  onMount( () => {
    const url = new URL( location.href )
    const fragment = new URLSearchParams( url.hash.slice( 1 ) )
    const discordCode = url.searchParams.get( `code` )
    const method = discordCode ? `discord` : fragment.get( `method` )
    const code = discordCode ?? fragment.get( `code` )

    history.replaceState( null, ``, url.pathname )

    attempt = !code || !isLoginMethod( method ) ? null : auth.login( method, code ).then( failure => {
      if (failure) attempt = failure
      else location.replace( auth.takeReturnPath() )
    } )
  } )
</script>

<section class={classes.callback} aria-live="polite">
  {#if attempt === undefined || attempt instanceof Promise}
    <h1 class={classes.title}>{t( `headings.loggingIn` )}</h1>
  {:else}
    <h1 class={classes.title}>{attempt ? t( `headings.failed` ) : t( `headings.missing` )}</h1>
    <p class={classes.text}>{attempt ? describeLoginFailure( attempt ) : t( `phrases.missing` )}</p>

    <div class={classes.actions}>
      <Button aria-haspopup="dialog" commandfor={LOGIN_DIALOG_ID} command="show-modal">{t( `actions.login` )}</Button>
      <Button variant="quiet" href="/">{t( `actions.home` )}</Button>
    </div>
  {/if}
</section>
