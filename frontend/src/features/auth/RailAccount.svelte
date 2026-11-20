<script module lang="ts">
  const LOGOUT_DIALOG_ID = `logout-dialog`
</script>

<script lang="ts">
  import { onMount } from "svelte"
  import { createTranslator } from "@fet/translation"
  import { clientConfig } from "@/config.client"
  import defaultAvatar from "./default-avatar.svg?url"
  import { auth, LOGIN_DIALOG_ID } from "./authRune.svelte"
  import translation from "./_translation"
  import classes from "./RailAccount.module.css"
  import LogoutDialog from "./LogoutDialog.svelte"
  import LoginDialog from "./LoginDialog.svelte"

  /** Where the frame places the panel (the rail's class); the frame finds it by `data-frame="account"` */
  let { class: placement = `` }:{
    class?: string
  } = $props()

  const t = createTranslator( translation )

  const user = $derived( auth.session?.user )
  const avatarUrl = $derived( user?.avatarUri ? clientConfig.BACKEND_ORIGIN + user.avatarUri : defaultAvatar )

  // `location` exists only in the browser
  let discordUri = $state<string>()

  onMount( () => {
    discordUri = auth.getDiscordIntegrationLink()
    auth.loadSession()
  } )
</script>

{#snippet avatar()}
  <img class={classes.avatar} src={avatarUrl} alt="" width="40" height="40" />
{/snippet}

<LoginDialog
  id={LOGIN_DIALOG_ID}
  {discordUri}
  isLoggedIn={!!user}
  loginAttempt={auth.loginAttempt}
  onDiscord={() => auth.rememberReturn()}
  onCode={code => auth.login( `cactu-discord-bot`, code )}
  onClose={() => auth.forgetFailedLogin()}
/>

<LogoutDialog id={LOGOUT_DIALOG_ID} onLogout={() => auth.logout()} />

{#if user}
  <button class={[ classes.userPanel, placement ]} type="button" aria-haspopup="dialog" commandfor={LOGOUT_DIALOG_ID} command="show-modal" data-frame="account">
    {@render avatar()}
    <b class={classes.name}>{user.name}</b>
    <span class={classes.label}>{t( `actions.logout` )}</span>
  </button>
{:else if auth.session === null}
  <button class={[ classes.userPanel, placement ]} type="button" aria-haspopup="dialog" commandfor={LOGIN_DIALOG_ID} command="show-modal" data-frame="account">
    {@render avatar()}
    <b class={classes.name}>{t( `labels.guest` )}</b>
    <span class={classes.label}>{t( `actions.login` )}</span>
  </button>
{:else if auth.isUnreachable}
  <span class={[ classes.userPanel, placement ]} title={t( `phrases.unreachable` )} data-frame="account">
    {@render avatar()}
    <b class={classes.name}>{t( `labels.account` )}</b>
    <span class={classes.label}>{t( `labels.unavailable` )}</span>
  </span>
{:else}
  <span class={[ classes.userPanel, placement ]} aria-busy="true" data-frame="account">
    {@render avatar()}
    <b class={[ classes.name, classes.isPlaceholder ]} aria-hidden="true">{t( `labels.guest` )}</b>
    <span class={[ classes.label, classes.isPlaceholder ]} aria-hidden="true">{t( `actions.login` )}</span>
    <span class="visuallyHidden">{t( `phrases.loading` )}</span>
  </span>
{/if}
