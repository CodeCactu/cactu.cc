<script lang="ts">
  import classes from "./TextArea.module.css"
  import type { HTMLTextareaAttributes } from "svelte/elements"

  let { value = $bindable( `` ), class: placement = ``, ...attributes }:HTMLTextareaAttributes & {
    value?: string
    class?: string
  } = $props()
</script>

<textarea class={[ classes.textArea, placement ]} bind:value {...attributes}></textarea>
