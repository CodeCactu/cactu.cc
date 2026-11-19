<script lang="ts">
  import { Icon, type IconName } from "@fet/icons"
  import classes from "./TextField.module.css"
  import type { HTMLInputAttributes } from "svelte/elements"

  /** Without `onIconClick` the icon is a label: a click on it focuses the input */
  let { value = $bindable( `` ), size = `normal`, font = `text`, icon, iconSide = `left`, iconLabel, onIconClick, class: placement = ``, ...attributes }:Omit<HTMLInputAttributes, `size`> & {
    value?: string
    size?: `normal` | `big`
    font?: `text` | `code`
    icon?: IconName
    iconSide?: `left` | `right`
    iconLabel?: string
    onIconClick?: () => void
    class?: string
  } = $props()
</script>

{#snippet iconPart()}
  {#if icon && onIconClick}
    <button class={classes.iconButton} type="button" aria-label={iconLabel} onclick={onIconClick}><Icon name={icon} /></button>
  {:else if icon}
    <span class={classes.icon}><Icon name={icon} /></span>
  {/if}
{/snippet}

<svelte:element this={onIconClick ? `div` : `label`} class={[ classes.field, size === `normal` ? classes.isNormal : classes.isBig, font === `code` && classes.isCode, placement ]}>
  {#if iconSide === `left`}{@render iconPart()}{/if}
  <input type="text" bind:value {...attributes} />
  {#if iconSide === `right`}{@render iconPart()}{/if}
</svelte:element>
