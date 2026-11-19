<script lang="ts">
  import { Icon } from "@fet/icons"
  import classes from "./Checkbox.module.css"
  import type { HTMLInputAttributes } from "svelte/elements"
  import type { Snippet } from "svelte"

  let { checked = $bindable( false ), size = `small`, title, class: placement = ``, children, ...attributes }:Omit<HTMLInputAttributes, `size`> & {
    checked?: boolean
    size?: `small` | `big`
    class?: string
    children: Snippet
  } = $props()
</script>

<label class={[ classes.checkbox, size === `small` ? classes.isSmall : classes.isBig, placement ]} {title}>
  <input type="checkbox" bind:checked {...attributes} />
  <span class={classes.box}><Icon name="check" /></span>
  <span>{@render children()}</span>
</label>
