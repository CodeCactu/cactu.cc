<script lang="ts">
  import { createTranslator } from "@fet/translation"
  import { IconButton } from "@fet/controls"
  import translation from "./_translation"
  import classes from "./Dialog.module.css"
  import type { Snippet } from "svelte"

  /** Opened by buttons with `commandfor={id} command="show-modal"` */
  let { id, title, element = $bindable(), onClose, children }:{
    id: string
    title: string
    element?: HTMLDialogElement
    onClose?: () => void
    children: Snippet
  } = $props()

  const t = createTranslator( translation )

  // `closedby="any"` does this where it is supported
  function closeOnBackdrop( event:MouseEvent ) {
    if (!element || event.target !== element) return

    const box = element.getBoundingClientRect()
    const isOutside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom
    if (isOutside) element.close()
  }
</script>

<dialog class={classes.dialog} {id} aria-labelledby="{id}-title" closedby="any" bind:this={element} onclose={onClose} onclick={closeOnBackdrop}>
  <header class={classes.head}>
    <h2 class={classes.title} id="{id}-title">{title}</h2>
    <IconButton icon="close" label={t( `actions.close` )} commandfor={id} command="close" />
  </header>

  {@render children()}
</dialog>
