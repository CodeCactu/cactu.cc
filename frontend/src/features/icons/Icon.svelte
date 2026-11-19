<script lang="ts">
  import { ICONS, type IconName } from "./icons"
  import classes from "./Icon.module.css"

  let { name }:{
    name: IconName
  } = $props()
</script>

<svg class={classes.icon} viewBox="0 0 24 24" aria-hidden="true">{@html ICONS[ name ]}</svg>
