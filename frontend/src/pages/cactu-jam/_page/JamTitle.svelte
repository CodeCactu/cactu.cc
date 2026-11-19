<script lang="ts">
  import { createTranslator } from "@fet/translation"
  import { LiveDot } from "@fet/icons"
  import { formatDate } from "./dates"
  import translation from "./_translation"
  import classes from "./JamTitle.module.css"
  import type { JamPhase } from "@fet/cactuJam"

  /**
   * The jam's title: its name and edition, and below it, quiet, how long the voting lasts. The cactu font has no #: it is
   * drawn, at the letters' cap height and stroke, and read out from hidden text. Without an edition (none announced, or the
   * backend down) it is the name alone
   */
  let { number, phase }:{
    number?: number
    phase?: JamPhase
  } = $props()

  const t = createTranslator( translation )

  const deadline = $derived( phase?.endsAt && formatDate( phase.endsAt, { day:`numeric`, month:`long`, hour:`2-digit`, minute:`2-digit` } ) )
</script>

<h1 class={classes.name}>CactuJam{#if number !== undefined}<svg class={classes.hash} viewBox="0 0 12 12" aria-hidden="true"><path d="M4.1 1.15v9.7M7.9 1.15v9.7M1.15 4.1h9.7M1.15 7.9h9.7" /></svg><span class="visuallyHidden">#</span>{number}{/if}</h1>

{#if phase?.isVoting && phase.timeLeft}
  <p class={classes.phase} title={deadline ? t( `phrases.deadline`, { date:deadline } ) : undefined}>
    <LiveDot />
    <span>{t( `phrases.votingLeft` )} <b>{phase.timeLeft}</b></span>
  </p>
{:else if phase?.isVoting}
  <p class={classes.phase}>
    <LiveDot />
    <span>{t( `phrases.votingOpen` )}</span>
  </p>
{:else if phase}
  <p class={classes.phase}>{t( `phrases.votingEnded` )}</p>
{/if}
