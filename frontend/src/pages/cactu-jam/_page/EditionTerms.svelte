<script lang="ts">
  import { createTranslator } from "@fet/translation"
  import { formatDate } from "./dates"
  import translation from "./_translation"
  import classes from "./EditionTerms.module.css"
  import type { Edition } from "@fet/cactuJam"

  /**
   * The edition's terms, known from the jam's start (its announcement): what the games were made for, when and with what.
   * The voter judges by them (the theme category, the assets in the realisation), so they lie just above the tables
   */
  let { edition }:{ edition: Edition } = $props()

  const HOUR_MS = 60 * 60 * 1000

  const t = createTranslator( translation )

  const hours = $derived( Math.round( (edition.endsAt.getTime() - edition.startsAt.getTime()) / HOUR_MS ) )
</script>

<section class={classes.terms} aria-label={t( `headings.terms` )}>
  <dl class={classes.list}>
    <div>
      <dt class={classes.label}>{t( `labels.theme` )}</dt>
      <dd class={classes.value}><b>{edition.theme}</b></dd>
    </div>

    <div>
      <dt class={classes.label}>{t( `labels.extraThemes` )}</dt>
      <dd class={classes.value}>
        {#each edition.extraThemes as theme, index (theme)}{index ? `, ` : ``}<b>{theme}</b>{/each}
        <span class={classes.note}>· {t( `phrases.extraThemesNote` )}</span>
      </dd>
    </div>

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
      <dd class={classes.value}>{edition.assetsRule}</dd>
    </div>
  </dl>
</section>
