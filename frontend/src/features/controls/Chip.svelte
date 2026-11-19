<script lang="ts">
  import classes from "./Chip.module.css"
  import type { HTMLButtonAttributes } from "svelte/elements"
  import type { Snippet } from "svelte"

  let { size = `small`, isCurrent = false, class: placement = ``, children, ...attributes }:HTMLButtonAttributes & {
    size?: `small` | `normal`
    isCurrent?: boolean
    class?: string
    children: Snippet
  } = $props()
</script>

<button class={[ classes.chip, size === `small` ? classes.isSmall : classes.isNormal, placement ]} type="button" aria-current={isCurrent || undefined} {...attributes}>{@render children()}</button>
