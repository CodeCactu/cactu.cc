<script lang="ts">
  import { createTranslator } from "@fet/translation"
  import translation from "./_translation"
  import classes from "./LogoutDialog.module.css"
  import Dialog from "./Dialog.svelte"

  let { id, onLogout }:{ id: string, onLogout: () => void } = $props()

  const t = createTranslator( translation )
</script>

<Dialog {id} title={t( `headings.logout` )}>
  <p class={classes.text}>{t( `phrases.logoutNote` )}</p>

  <div class={classes.actions}>
    <button class={classes.logout} type="button" commandfor={id} command="close" onclick={onLogout}>{t( `actions.logout` )}</button>
    <button class={classes.stay} type="button" commandfor={id} command="close">{t( `actions.stay` )}</button>
  </div>
</Dialog>
