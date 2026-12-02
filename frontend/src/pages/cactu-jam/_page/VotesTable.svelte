<script module lang="ts">
  import type { CactuJamUserVotes, GameId } from "@fet/backends/cactu"

  /** One voter's ratings of one game: a game of the voter, or a voter of the game */
  export type VotesTableRow = {
    id: string
    name: string
    isOwn: boolean
    gameId: GameId
    votes: CactuJamUserVotes
    comment: undefined | string
  }
</script>

<script lang="ts">
  import { createTranslator } from "@fet/translation"
  import { Icon } from "@fet/icons"
  import { findTierPlace } from "./votes"
  import { rankRating, type JamCategory } from "./categories"
  import translation from "./_translation"
  import classes from "./VotesTable.module.css"

  /** Its rows' ratings in every category, each comment under its row; hidden, only whether a game is rated and commented */
  let { rowHeading, ownNote, rows, categories, isContentShown }:{
    rowHeading: string
    /** Beside the row where the voter is the game's author */
    ownNote: string
    rows: VotesTableRow[]
    categories: JamCategory[]
    isContentShown: boolean
  } = $props()

  const RANK_CLASSES = { perfect:classes.isPerfect, highest:classes.isHighest }

  const t = createTranslator( translation )
</script>

<div class={classes.scroll}>
  <table class={classes.table}>
    <thead>
      <tr>
        <th scope="col">{rowHeading}</th>
        {#each categories as category (category.id)}<th scope="col">{category.name}</th>{/each}
        <th scope="col" class={classes.commentMark}><Icon name="comment" /><span class="visuallyHidden">{t( `labels.commentColumn` )}</span></th>
      </tr>
    </thead>

    <tbody>
      {#each rows as row (row.id)}
        <tr class={[ row.isOwn && classes.isOwn, row.comment && isContentShown && classes.hasComment ]}>
          <th scope="row">{row.name}{#if row.isOwn}<span class={classes.ownNote}>{ownNote}</span>{/if}</th>

          {#each categories as category (category.id)}
            {@const tierPlace = findTierPlace( row.votes, category.id, row.gameId )}

            {@const rank = tierPlace && rankRating( category, tierPlace.rating, tierPlace.place )}

            {#if tierPlace && isContentShown}
              <td class={[ classes.rating, rank && RANK_CLASSES[ rank ] ]} title={t( `labels.tierPlace`, tierPlace )}><b>{tierPlace.rating}</b> <small>{tierPlace.place}/{tierPlace.count}</small></td>
            {:else if tierPlace}
              <td class={[ classes.rating, classes.isRated ]}><Icon name="check" /></td>
            {:else}
              <td class={[ classes.rating, classes.isMissing ]}>—</td>
            {/if}
          {/each}

          <td class={classes.commentMark}>{#if row.comment}<Icon name="comment" />{/if}</td>
        </tr>

        {#if row.comment && isContentShown}
          <tr class={[ classes.commentRow, row.isOwn && classes.isOwn ]}>
            <td colspan={categories.length + 2}><p class={classes.comment}>{row.comment}</p></td>
          </tr>
        {/if}
      {/each}
    </tbody>
  </table>
</div>
