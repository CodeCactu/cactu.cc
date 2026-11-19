<script lang="ts" generics="Value">
  import classes from "./SegmentedChoice.module.css"

  type Option = {
    value: Value
    label: string
    title?: string
  }

  let { options, value, label, onChoose, class: placement = `` }:{
    options: Option[]
    value?: Value | null
    label: string
    onChoose: (value:Value) => void
    class?: string
  } = $props()
</script>

<div class={[ classes.segments, placement ]} role="group" aria-label={label}>
  {#each options as option, index (index)}
    <button type="button" aria-pressed={option.value === value} title={option.title} onclick={() => onChoose( option.value )}>{option.label}</button>
  {/each}
</div>
