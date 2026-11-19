<script lang="ts">
  import { createTranslator, defaultLanguage } from "@fet/translation"
  import { Checkbox, Chip, TextField } from "@fet/controls"
  import { translateCategory } from "./categories"
  import translation from "./_translation"
  import classes from "./HeadsToolbar.module.css"

  let { typedQuery = $bindable(), category = $bindable(), isFullOnly = $bindable(), categories, hasFullSkins }:{
    typedQuery: string
    category: string
    isFullOnly: boolean
    categories: [category:string, count:number][]
    hasFullSkins: boolean
  } = $props()

  const t = createTranslator( translation )
  const numberFormat = new Intl.NumberFormat( defaultLanguage )
</script>

<section class={classes.toolbar} aria-label={t( `headings.search` )}>
  <div class={classes.searchRow}>
    <TextField class={classes.search} size="big" type="search" icon="search" placeholder={t( `phrases.searchPlaceholder` )} autocomplete="off" bind:value={typedQuery} />

    {#if hasFullSkins}
      <Checkbox size="big" title={t( `phrases.fullOnlyHint` )} bind:checked={isFullOnly}>
        {t( `labels.fullOnly` )} <span class={classes.toggleNote}>{t( `labels.fullOnlyNote` )}</span>
      </Checkbox>
    {/if}
  </div>

  {#if categories.length}
    <div class={classes.categories}>
      {#each categories as [ name, count ] (name)}
        <Chip size="normal" isCurrent={name === category} onclick={() => category = name}>
          <span>{name ? translateCategory( name ) : t( `labels.allCategories` )}</span>
          <span class={classes.count}>{numberFormat.format( count )}</span>
        </Chip>
      {/each}
    </div>
  {/if}
</section>
