<script lang="ts">
  import { createTranslator } from "@fet/translation"
  import { Button } from "@fet/controls"
  import translation from "./_translation"
  import classes from "./LogoutDialog.module.css"
  import Dialog from "./Dialog.svelte"

  let { id, onLogout }:{
    id: string
    onLogout: () => void
  } = $props()

  const t = createTranslator( translation )
</script>

<Dialog {id} title={t( `headings.logout` )}>
  <p class={classes.text}>{t( `phrases.logoutNote` )}</p>

  <div class={classes.actions}>
    <Button variant="danger" isWide commandfor={id} command="close" onclick={onLogout}>{t( `actions.logout` )}</Button>
    <Button variant="quiet" isWide commandfor={id} command="close">{t( `actions.stay` )}</Button>
  </div>
</Dialog>
