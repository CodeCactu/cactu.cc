<script lang="ts">
  import { createTranslator } from "@fet/translation"
  import { LiveDot } from "@fet/icons"
  import { formatDate } from "./dates"
  import translation from "./_translation"
  import classes from "./JamTitle.module.css"
  import type { JamPhase } from "@fet/cactuJam"

  /**
   * The jam's title: its name and edition, and below it, quiet, how long the voting lasts. The cactu font has no #: it is
   * drawn, at the letters' cap height and stroke, and read out from hidden text
   */
  let { number, phase, votingEndsAt }:{ number: number, phase: JamPhase, votingEndsAt: Date } = $props()

  const t = createTranslator( translation )

  const deadline = $derived( formatDate( votingEndsAt, { day:`numeric`, month:`long`, hour:`2-digit`, minute:`2-digit` } ) )
</script>

<h1 class={classes.name}>CactuJam<svg class={classes.hash} viewBox="0 0 12 12" aria-hidden="true"><path d="M4.1 1.15v9.7M7.9 1.15v9.7M1.15 4.1h9.7M1.15 7.9h9.7" /></svg><span class="visuallyHidden">#</span>{number}</h1>

{#if phase.isVoting}
  <p class={classes.phase} title={t( `phrases.deadline`, { date:deadline } )}>
    <LiveDot />
    <span>{t( `phrases.votingLeft` )} <b>{phase.timeLeft}</b></span>
  </p>
{:else}
  <p class={classes.phase}>{t( `phrases.votingEnded` )}</p>
{/if}
