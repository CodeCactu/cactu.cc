<script lang="ts">
  import { createTranslator } from "@fet/translation"
  import { Button, Checkbox, Chip } from "@fet/controls"
  import { loadCactuJamVoters, type CactuJamGame, type CactuJamVoter, type GameId } from "@fet/backends/cactu"
  import { Dialog } from "@fet/auth"
  import { findTierPlace, measureProgress } from "./votes"
  import { formatDate } from "./dates"
  import translation from "./_translation"
  import VotesTable from "./VotesTable.svelte"
  import classes from "./VotesOverview.module.css"
  import GameThumb from "./GameThumb.svelte"
  import type { JamCategory } from "./categories"

  type View = `voters` | `games`

  /**
   * For the jam's managers: everyone's votes and comments in a popup, loaded anew whenever it opens, by voter or by game. The
   * ratings and comments stay hidden (only whether a game is rated and commented) until shown, every time it opens
   */
  let { jamNumber, games, categories }:{
    jamNumber: number
    games: CactuJamGame[]
    categories: JamCategory[]
  } = $props()

  const DIALOG_ID = `votesOverview`

  const VIEWS:View[] = [ `voters`, `games` ]

  const t = createTranslator( translation )

  const gameIds = $derived( games.map( game => game.id ) )
  const categoryIds = $derived( categories.map( category => category.id ) )

  let voters = $state.raw<undefined | null | Promise<unknown> | CactuJamVoter[]>()
  let isContentShown = $state( false )
  let view = $state<View>( `voters` )

  function loadVoters() {
    isContentShown = false

    const loading:Promise<unknown> = loadCactuJamVoters( jamNumber ).then( loaded => {
      if (voters === loading) voters = loaded
    }, () => {
      if (voters === loading) voters = null
    } )

    voters = loading
  }

  function isFullyRated( voter:CactuJamVoter, gameId:GameId ) {
    return categories.every( category => findTierPlace( voter.votes, category.id, gameId ) )
  }
</script>

<Button variant="quiet" isWide commandfor={DIALOG_ID} command="show-modal" onclick={loadVoters}>{t( `actions.showVotes` )}</Button>

<Dialog id={DIALOG_ID} title={t( `headings.votes` )} class={classes.dialog}>
  {#snippet actions()}
    <Checkbox bind:checked={isContentShown}>{t( `labels.showRatings` )}</Checkbox>
  {/snippet}

  {#if voters === null}
    <p class={classes.note}>{t( `phrases.votesFailed` )}</p>
  {:else if !voters || voters instanceof Promise}
    <p class={classes.note}>{t( `phrases.votesLoading` )}</p>
  {:else if !voters.length}
    <p class={classes.note}>{t( `phrases.noVotes` )}</p>
  {:else}
    <div class={classes.bar}>
      <p class={classes.note}>{t( isContentShown ? `phrases.votesLegend` : `phrases.ratingsHidden` )}</p>

      <div class={classes.views} role="group" aria-label={t( `labels.view` )}>
        {#each VIEWS as option (option)}
          <Chip isCurrent={view === option} aria-pressed={view === option} onclick={() => view = option}>{t( `labels.views.${option}` )}</Chip>
        {/each}
      </div>
    </div>

    <div class={classes.groups}>
      {#if view === `voters`}
        {#each voters as voter (voter.account.id)}
          {@const progress = measureProgress( voter.votes, categoryIds, gameIds )}
          {@const commentCount = games.filter( game => voter.comments[ game.id ] ).length}

          <details class={classes.group}>
            <summary class={classes.summary}>
              <b class={classes.name}>{voter.account.name}</b>
              <span class={[ classes.progress, !progress.missing && classes.isValid ]}>{t( `labels.voterProgress`, { placed:progress.placed, total:progress.total } )}</span>
              {#if commentCount}<span class={classes.comments}>{t( `labels.comments`, { count:commentCount } )}</span>{/if}
              <time class={classes.updatedAt} datetime={voter.updatedAt.toISOString()}>{t( `labels.updatedAt`, { time:formatDate( voter.updatedAt, { day:`2-digit`, month:`2-digit`, hour:`2-digit`, minute:`2-digit` } ) } )}</time>
            </summary>

            <VotesTable
              rowHeading={t( `labels.game` )}
              ownNote={t( `labels.ownGame` )}
              rows={games.map( game => ({ id:game.id, name:game.name, isOwn:game.author.id === voter.account.id, gameId:game.id, votes:voter.votes, comment:voter.comments[ game.id ] }) )}
              {categories}
              {isContentShown}
            />
          </details>
        {/each}
      {:else}
        {#each games as game (game.id)}
          {@const fullCount = voters.filter( voter => isFullyRated( voter, game.id ) ).length}
          {@const commentCount = voters.filter( voter => voter.comments[ game.id ] ).length}

          <details class={classes.group}>
            <summary class={classes.summary}>
              <GameThumb {game} class={classes.thumb} />
              <b class={classes.name}>{game.name}</b>
              <span class={classes.author}>{game.author.name}</span>
              <span class={[ classes.progress, fullCount === voters.length && classes.isValid ]}>{t( `labels.fullyRated`, { count:fullCount, total:voters.length } )}</span>
              {#if commentCount}<span class={classes.comments}>{t( `labels.comments`, { count:commentCount } )}</span>{/if}
            </summary>

            <VotesTable
              rowHeading={t( `labels.voter` )}
              ownNote={t( `labels.author` )}
              rows={voters.map( voter => ({ id:`${voter.account.id}`, name:voter.account.name, isOwn:game.author.id === voter.account.id, gameId:game.id, votes:voter.votes, comment:voter.comments[ game.id ] }) )}
              {categories}
              {isContentShown}
            />
          </details>
        {/each}
      {/if}
    </div>
  {/if}
</Dialog>
