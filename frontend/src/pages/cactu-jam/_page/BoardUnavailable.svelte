<script lang="ts">
  import { createTranslator } from "@fet/translation"
  import translation from "./_translation"
  import classes from "./BoardUnavailable.module.css"

  /**
   * In place of the voting: when the edition or its games could not be loaded (the backend is down), or, `isAnnounced` false,
   * when no edition has been announced yet (not a failure, so not marked as one)
   */
  let { isAnnounced = true }:{
    isAnnounced?: boolean
  } = $props()

  const t = createTranslator( translation )
</script>

<p class={[ classes.note, isAnnounced && classes.isFailure ]}>{isAnnounced ? t( `phrases.boardUnavailable` ) : t( `phrases.noEdition` )}</p>
