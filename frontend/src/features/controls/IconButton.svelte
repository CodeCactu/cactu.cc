<script lang="ts">
  import { Icon, type IconName } from "@fet/icons"
  import classes from "./IconButton.module.css"
  import type { HTMLButtonAttributes } from "svelte/elements"

  let { icon, label, class: placement = ``, ...attributes }:HTMLButtonAttributes & {
    icon: IconName
    label: string
    class?: string
  } = $props()
</script>

<button class={[ classes.iconButton, placement ]} type="button" aria-label={label} {...attributes}><Icon name={icon} /></button>
