<script lang="ts">
  import classes from "./LiveDot.module.css"

  /**
   * A small light that pulses while something is happening now (a running jam's voting), in the live colour. `label` is its
   * word for screen readers (the eye sees the light); without one it is decoration. `size` is its diameter in px, `class`
   * places it
   */
  let { label, size = 8, class: className = `` }:{
    label?: string
    size?: number
    class?: string
  } = $props()
</script>

<span class={[ classes.dot, className ]} style:width="{size}px" style:height="{size}px" aria-hidden={label ? undefined : true}>
  {#if label}<span class="visuallyHidden">{label}</span>{/if}
</span>
