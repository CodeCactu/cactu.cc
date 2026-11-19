<script lang="ts">
  import { Icon, type IconName } from "@fet/icons"
  import classes from "./Button.module.css"
  import type { HTMLAnchorAttributes, HTMLButtonAttributes } from "svelte/elements"
  import type { Snippet } from "svelte"

  type ButtonLook = {
    variant?: `main` | `quiet` | `danger`
    icon?: IconName
    isWide?: boolean
    class?: string
    children: Snippet
  }

  /** A link when given `href` */
  let { variant = `main`, icon, isWide = false, class:placement = ``, children, ...attributes }:ButtonLook & (HTMLAnchorAttributes | HTMLButtonAttributes) = $props()

  const VARIANTS = { main:classes.isMain, quiet:classes.isQuiet, danger:classes.isDanger }

  const className = $derived([ classes.button, VARIANTS[ variant ], isWide && classes.isWide, placement ])
</script>

{#snippet content()}
  {#if icon}<Icon name={icon} />{/if}
  {@render children()}
{/snippet}

{#if `href` in attributes && attributes.href !== undefined}
  <a class={className} {...attributes as HTMLAnchorAttributes}>{@render content()}</a>
{:else}
  <button class={className} type="button" {...attributes as HTMLButtonAttributes}>{@render content()}</button>
{/if}
