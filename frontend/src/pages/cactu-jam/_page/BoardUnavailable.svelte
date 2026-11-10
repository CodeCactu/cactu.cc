<script lang="ts">
  import { createTranslator } from "@fet/translation"
  import translation from "./_translation"
  import classes from "./BoardUnavailable.module.css"

  /** In place of the voting when the games could not be loaded (the backend is down) */
  const t = createTranslator( translation )
</script>

<p class={classes.note}>{t( `phrases.boardUnavailable` )}</p>
