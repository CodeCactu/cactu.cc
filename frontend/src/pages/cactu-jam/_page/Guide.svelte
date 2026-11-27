<script module lang="ts">
  /**
   * Who is looking: the session is still loading (or the vote), a guest, a logged-in person outside the Cactu community (only
   * members vote), a voter whose vote is loaded, anyone after the voting ended, or a voter whose vote failed to load
   */
  export type GuideMode = `loading` | `guest` | `nonMember` | `voter` | `ended` | `failed`

  /** The last save: none yet, its time, or that it failed */
  export type SaveStatus = null | { savedAt: Date } | `failed`
</script>

<script lang="ts">
  import { createTranslator, defaultLanguage } from "@fet/translation"
  import { Icon } from "@fet/icons"
  import { Button } from "@fet/controls"
  import { LOGIN_DIALOG_ID } from "@fet/auth"
  import translation from "./_translation"
  import classes from "./Guide.module.css"
  import type { Snippet } from "svelte"
  import type { Progress } from "./votes"

  /**
   * The instruction, and below it how far the vote is (every change is saved at once, and this says so), or why there is no
   * voting. A game's card opens over it (it is the card's anchor)
   */
  let { mode, progress, categoryCount, saveStatus, isCovered, tools }:{
    mode: GuideMode
    progress: Progress
    categoryCount: number
    saveStatus: SaveStatus
    /** A game's card lies over it */
    isCovered: boolean
    /** Below everything: the tools of the jam's managers */
    tools?: Snippet
  } = $props()

  const STEPS = [ `open`, `drag`, `remove`, `complete` ] as const

  const t = createTranslator( translation )
  const id = $props.id()

  const saved = $derived( typeof saveStatus === `object` && saveStatus ? saveStatus.savedAt.toLocaleTimeString( defaultLanguage, { hour:`2-digit`, minute:`2-digit` } ) : null )
</script>

<aside class={[ classes.guide, isCovered && classes.isCovered ]} aria-labelledby="{id}-title">
  <h2 class={classes.title} id="{id}-title">{t( `headings.guide` )}</h2>

  <ol class={classes.steps}>
    {#each STEPS as step (step)}
      <li>{t( `phrases.steps.${step}` )}</li>
    {/each}
  </ol>

  {#if mode === `voter`}
    <section class={[ classes.progress, !progress.missing && classes.isValid ]} aria-live="polite">
      <div class={classes.progressHead}>
        <span class={classes.label}>{t( `labels.progress` )}</span>
        <b class={classes.count}>{progress.placed} / {progress.total}</b>
      </div>

      <span class={classes.pills} aria-hidden="true">
        {#each { length:categoryCount }, index (index)}
          <i class={[ index < progress.doneCategories && classes.isFull ]}></i>
        {/each}
      </span>

      <p class={classes.state}>
        {#if progress.missing}
          {t( `phrases.voteMissing`, { ratings:t( `labels.missingRatings`, { count:progress.missing } ), categories:t( `labels.missingCategories`, { count:progress.missingCategories } ) } )}
        {:else}
          {t( `phrases.voteValid` )}
        {/if}
      </p>

      {#key saveStatus}
        <p class={[ classes.saved, saveStatus && classes.isFresh, saveStatus === `failed` && classes.isFailed ]}>
          {#if saveStatus === `failed`}
            {t( `phrases.saveFailed` )}
          {:else}
            <Icon name="check" />{saved ? t( `phrases.saved`, { time:saved } ) : t( `phrases.autosave` )}
          {/if}
        </p>
      {/key}
    </section>
  {:else if mode === `guest`}
    <section class={classes.note}>
      <p><b>{t( `phrases.loginNote` )}</b> {t( `phrases.loginNoteMore` )}</p>
      <Button aria-haspopup="dialog" commandfor={LOGIN_DIALOG_ID} command="show-modal">{t( `actions.login` )}</Button>
    </section>
  {:else if mode === `nonMember`}
    <p class={classes.note}>{t( `phrases.memberNote` )}</p>
  {:else if mode === `ended`}
    <p class={classes.note}>{t( `phrases.votingEndedNote` )}</p>
  {:else if mode === `failed`}
    <p class={[ classes.note, classes.isFailed ]}>{t( `phrases.loadFailed` )}</p>
  {/if}

  {#if tools}
    <div class={classes.tools}>{@render tools()}</div>
  {/if}
</aside>
