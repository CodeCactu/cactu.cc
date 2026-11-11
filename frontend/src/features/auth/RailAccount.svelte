<script lang="ts">
  import { onMount } from "svelte"
  import { createTranslator } from "@fet/translation"
  import { clientConfig } from "@/config.client"
  import defaultAvatar from "./default-avatar.svg?url"
  import { auth } from "./authRune.svelte"
  import translation from "./_translation"
  import classes from "./RailAccount.module.css"

  /** Where the frame places the panel (the rail's class); the frame finds it by `data-frame="account"` */
  let { class:placement = `` }:{ class?: string } = $props()

  const t = createTranslator( translation )

  const user = $derived( auth.session?.user )
  const avatarUrl = $derived( user?.avatarUri ? clientConfig.BACKEND_ORIGIN + user.avatarUri : defaultAvatar )

  // Coming back from Discord's login the URL holds its code: it becomes a session, and leaves the URL
  onMount( () => {
    const url = new URL( location.href )
    const code = url.searchParams.get( `code` )

    if (!code) {
      auth.loadSession()
      return
    }

    url.searchParams.delete( `code` )
    history.replaceState( null, ``, url )
    auth.login( code )
  } )
</script>

{#snippet avatar()}
  <img class={classes.avatar} src={avatarUrl} alt="" width="40" height="40" />
{/snippet}

{#if user}
  <button class={[ classes.userPanel, placement ]} type="button" onclick={() => auth.logout()} data-frame="account">
    {@render avatar()}
    <b class={classes.name}>{user.name}</b>
    <span class={classes.label}>{t( `actions.logout` )}</span>
  </button>
{:else if auth.session === null}
  <a class={[ classes.userPanel, placement ]} href={auth.getDiscordIntegrationLink()} onclick={() => auth.rememberReturn()} data-frame="account">
    {@render avatar()}
    <b class={classes.name}>{t( `labels.guest` )}</b>
    <span class={classes.label}>{t( `actions.login` )}</span>
  </a>
{:else if auth.isUnreachable}
  <span class={[ classes.userPanel, placement ]} title={t( `phrases.unreachable` )} data-frame="account">
    {@render avatar()}
    <b class={classes.name}>{t( `labels.account` )}</b>
    <span class={classes.label}>{t( `labels.unavailable` )}</span>
  </span>
{:else}
  <span class={[ classes.userPanel, placement ]} aria-busy="true" data-frame="account">
    {@render avatar()}
    <b class={[ classes.name, classes.placeholder ]} aria-hidden="true">{t( `labels.guest` )}</b>
    <span class={[ classes.label, classes.placeholder ]} aria-hidden="true">{t( `actions.login` )}</span>
    <span class="visuallyHidden">{t( `phrases.loading` )}</span>
  </span>
{/if}
