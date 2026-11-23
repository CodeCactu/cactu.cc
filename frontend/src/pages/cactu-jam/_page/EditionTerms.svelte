<script lang="ts">
  import { createTranslator } from "@fet/translation"
  import { splitParagraphs } from "./paragraphs"
  import { formatDate } from "./dates"
  import translation from "./_translation"
  import classes from "./EditionTerms.module.css"
  import type { CactuJamEdition } from "@fet/backends/cactu"

  /**
   * The edition's terms, known from the jam's start (its announcement): what the games were made for, when and with what.
   * The voter judges by them (the theme category, the assets in the realisation), so they lie just above the tables. The
   * description, the extra themes and the games' traits show only when the edition has them
   */
  let { edition }:{
    edition: CactuJamEdition
  } = $props()

  const HOUR_MS = 60 * 60 * 1000

  const t = createTranslator( translation )

  const hours = $derived( Math.round( (edition.endsAt.getTime() - edition.startsAt.getTime()) / HOUR_MS ) )
</script>

<section class={classes.terms} aria-label={t( `headings.terms` )}>
  {#if edition.description}
    <div class={classes.description}>
      {#each splitParagraphs( edition.description ) as paragraph, index (index)}<p>{paragraph}</p>{/each}
    </div>
  {/if}

  <dl class={classes.list}>
    <div>
      <dt class={classes.label}>{t( `labels.theme` )}</dt>
      <dd class={classes.value}><b>{edition.theme}</b></dd>
    </div>

    {#if edition.extraThemes.length}
      <div>
        <dt class={classes.label}>{t( `labels.extraThemes` )}</dt>
        <dd class={classes.value}>
          {#each edition.extraThemes as theme, index (theme)}{index ? `, ` : ``}<b>{theme}</b>{/each}
          <span class={classes.note}>· {t( `phrases.extraThemesNote` )}</span>
        </dd>
      </div>
    {/if}

    <div>
      <dt class={classes.label}>{t( `labels.duration` )}</dt>
      <dd class={classes.value}>
        <time datetime={edition.startsAt.toISOString()}>{formatDate( edition.startsAt, { day:`2-digit`, month:`2-digit`, year:`numeric`, hour:`2-digit`, minute:`2-digit` } )}</time>
        – <time datetime={edition.endsAt.toISOString()}>{formatDate( edition.endsAt, { day:`2-digit`, month:`2-digit`, hour:`2-digit`, minute:`2-digit` } )}</time>
        <span class={classes.note}>· {t( `labels.hours`, { count:hours } )}</span>
      </dd>
    </div>

    <div class={classes.assets}>
      <dt class={classes.label}>{t( `labels.assets` )}</dt>
      <dd class={classes.value}>{edition.assets}</dd>
    </div>

    {#if edition.gameTraits.length}
      <div class={classes.traits}>
        <dt class={classes.label}>{t( `labels.gameTraits` )}</dt>
        <dd class={classes.value}>
          <ul class={classes.traitList}>
            {#each edition.gameTraits as trait (trait)}<li>{trait}</li>{/each}
          </ul>
        </dd>
      </div>
    {/if}
  </dl>
</section>
