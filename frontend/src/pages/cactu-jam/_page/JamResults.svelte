<script lang="ts">
  import { createTranslator, defaultLanguage } from "@fet/translation"
  import { Icon } from "@fet/icons"
  import { Chip } from "@fet/controls"
  import { loadCactuJamResults, type CactuJamFormula, type CactuJamGame, type CactuJamRating, type CactuJamResults, type CactuJamViolationKind, type CactuJamViolations, type CactuJamVoter, type GameId } from "@fet/backends/cactu"
  import { rankRating, type JamCategory } from "./categories"
  import translation from "./_translation"
  import classes from "./JamResults.module.css"
  import GameThumb from "./GameThumb.svelte"

  /**
   * For the jam's managers: the jam's results as the backend counts them, the highest score first, each game with every voter's
   * points. A rules violation confirmed here counts the results anew; it is not saved
   */
  let { jamNumber, games, voters, categories }:{
    jamNumber: number
    games: CactuJamGame[]
    voters: CactuJamVoter[]
    categories: JamCategory[]
  } = $props()

  const PLACE_CLASSES = [ classes.isGold, classes.isSilver, classes.isBronze ]
  const RANK_CLASSES = { perfect:classes.isPerfect, highest:classes.isHighest }

  const numberFormat = new Intl.NumberFormat( defaultLanguage, { maximumFractionDigits:2 } )

  const t = createTranslator( translation )

  const gamesById = $derived( new Map( games.map( game => [ game.id, game ] ) ) )
  const voterNames = $derived( new Map( voters.map( voter => [ voter.account.id, voter.account.name ] ) ) )
  const voterComments = $derived( new Map( voters.map( voter => [ voter.account.id, voter.comments ] ) ) )

  let violations = $state.raw<CactuJamViolations>({})
  let results = $state.raw<undefined | null | CactuJamResults>()
  let isUpdating = $state( false )
  let loading:undefined | Promise<unknown>

  const violationChoices = $derived( !results ? [] : [ null, ...Object.keys( results.violationFactors ) as CactuJamViolationKind[] ] )

  const sympathies = $derived.by( () => {
    if (!results) return []

    const { ranking, countedVoterIds } = results

    return countedVoterIds.map( voterId => {
      const given = ranking
        .flatMap( result => result.votes.filter( vote => vote.voterId === voterId && !vote.isSelf ).map( vote => ({ gameId:result.gameId, points:Math.round( vote.points ) }) ) )
        .toSorted( (a, b) => b.points - a.points )

      return { voterId, highest:given[ 0 ], lowest:given.at( -1 ) }
    } )
  } )

  // In the formula's order: the categories whose points are added up, then those that multiply their sum
  const columns = $derived.by( () => {
    if (!results) return { quality:[], factors:[] }

    const { qualityWeights } = results.formula

    return {
      quality: categories.filter( category => Object.hasOwn( qualityWeights, category.id ) ),
      factors: categories.filter( category => !Object.hasOwn( qualityWeights, category.id ) ),
    }
  } )

  $effect( () => loadResults( violations ) )

  function loadResults( chosenViolations:CactuJamViolations ) {
    isUpdating = true

    const loadingNow:Promise<unknown> = loadCactuJamResults( jamNumber, chosenViolations ).then( loaded => {
      if (loading === loadingNow) results = loaded
    }, () => {
      if (loading === loadingNow) results = null
    } ).finally( () => {
      if (loading === loadingNow) isUpdating = false
    } )

    loading = loadingNow
  }

  function chooseViolation( gameId:GameId, kind:null | CactuJamViolationKind ) {
    const others = Object.fromEntries( Object.entries( violations ).filter( ([ id ]) => id !== gameId ) )
    violations = !kind ? others : { ...others, [ gameId ]:kind }
  }

  function listVoters( voterIds:number[] ) {
    return voterIds.map( voterId => voterNames.get( voterId ) ?? `#${voterId}` ).join( `, ` )
  }

  function formatGrade( gameId:GameId, points:number ) {
    return t( `labels.grade`, { game:gamesById.get( gameId )?.name ?? gameId, points } )
  }

  function formatRating( rating:CactuJamRating ) {
    return !rating.level ? `0` : `${rating.level} · ${rating.levelSize - rating.position}/${rating.levelSize}`
  }

  function explainPoints( rating:CactuJamRating, categoryId:string, points:number, formula:CactuJamFormula ) {
    if (!rating.level) return `0`

    const levelPoints = rating.level * formula.levelPoints
    const placePoints = rating.position * (formula.positionSteps[ categoryId ] ?? 0) * formula.levelPoints
    const base = !placePoints ? `${levelPoints}` : `(${levelPoints} + ${numberFormat.format( placePoints )})`

    return `${base} × ${numberFormat.format( formula.qualityWeights[ categoryId ] ?? 0 )} = ${Math.round( points )}`
  }

  function explainFactor( rating:CactuJamRating, categoryId:string, factor:number, formula:CactuJamFormula ) {
    const placeStep = !rating.level ? 0 : rating.position * (formula.positionSteps[ categoryId ] ?? 0)
    const measured = !placeStep ? `${rating.level}` : `${rating.level} + ${numberFormat.format( placeStep )}`

    return `${measured} → × ${numberFormat.format( factor )}`
  }

</script>

{#if results === null}
  <p class={classes.note}>{t( `phrases.resultsFailed` )}</p>
{:else if !results}
  <p class={classes.note}>{t( `phrases.resultsLoading` )}</p>
{:else}
  <div class={[ classes.results, isUpdating && classes.isUpdating ]} aria-busy={isUpdating}>
    <p class={classes.note}>{t( `phrases.countedVotes`, { count:results.countedVoterIds.length, total:results.countedVoterIds.length + results.skippedVoterIds.length } )}</p>

    {#if results.skippedVoterIds.length || results.reports.length || results.overBonusLimitVoterIds.length}
      <ul class={classes.warnings}>
        {#if results.skippedVoterIds.length}<li>{t( `phrases.skippedVoters`, { names:listVoters( results.skippedVoterIds ) } )}</li>{/if}
        {#if results.reports.length}<li>{t( `phrases.reports`, { reports:results.reports.map( report => t( `labels.report`, { game:gamesById.get( report.gameId )?.name ?? report.gameId, voter:voterNames.get( report.voterId ) ?? report.voterId } ) ).join( `, ` ) } )}</li>{/if}
        {#if results.overBonusLimitVoterIds.length}<li>{t( `phrases.overBonusLimit`, { count:results.maxBonuses, names:listVoters( results.overBonusLimitVoterIds ) } )}</li>{/if}
      </ul>
    {/if}

    <div class={classes.ranking}>
      {#each results.ranking as result (result.gameId)}
        {@const game = gamesById.get( result.gameId )}
        {@const reportCount = result.votes.filter( vote => vote.isReport && !vote.isSelf ).length}
        {@const sum = result.votes.filter( vote => !vote.isSelf ).map( vote => Math.round( vote.points ) ).join( ` + ` )}
        {@const commentCount = result.votes.filter( vote => voterComments.get( vote.voterId )?.[ result.gameId ] ).length}

        {#if game}
          <details class={classes.group}>
            <summary class={classes.summary}>
              <span class={[ classes.place, PLACE_CLASSES[ result.place - 1 ] ]}>{result.place}</span>
              <GameThumb {game} class={classes.thumb} />
              <b class={classes.name}>{game.name}</b>
              <span class={classes.author}>{game.author.name}</span>
              {#if result.violation}
                <span class={[ classes.flag, classes.isConfirmed ]}>{t( `labels.violationConfirmed`, { factor:numberFormat.format( result.violationFactor ) } )}</span>
              {:else if reportCount}
                <span class={classes.flag}>{t( `labels.reports`, { count:reportCount } )}</span>
              {/if}
              {#if commentCount}<span class={classes.comments}>{t( `labels.comments`, { count:commentCount } )}</span>{/if}
              <span class={classes.details}>{t( `labels.resultDetails`, { oldScore:result.oldScore, oldPlace:result.oldPlace } )}</span>
              <b class={classes.score}>{t( `labels.points`, { points:result.score } )}</b>
            </summary>

            <div class={classes.violation}>
              <span id="{jamNumber}-{game.id}-violation">{t( `labels.violation` )}</span>

              <div class={classes.choices} role="group" aria-labelledby="{jamNumber}-{game.id}-violation">
                {#each violationChoices as kind (kind)}
                  <Chip class={kind ? classes.isViolationChoice : ``} isCurrent={result.violation === kind} aria-pressed={result.violation === kind} onclick={() => chooseViolation( game.id, kind )}>
                    {kind ? t( `labels.violations.${kind}`, { factor:numberFormat.format( results.violationFactors[ kind ] ) } ) : t( `labels.violations.none` )}
                  </Chip>
                {/each}
              </div>
            </div>

            <div class={classes.scroll}>
              <table class={[ classes.table, classes.isFormula ]}>
                <thead>
                  <tr>
                    <th scope="col" rowspan="2" class={classes.voter}>{t( `labels.voter` )}</th>
                    <th scope="colgroup" colspan={columns.quality.length + 1} class={classes.isGroupStart}>{t( `labels.qualityGroup` )}</th>
                    <th scope="colgroup" colspan={columns.factors.length} class={classes.isGroupStart}>{t( `labels.factorsGroup` )}</th>
                    <th scope="col" rowspan="2" class={[ classes.isGroupStart, classes.number ]}>{t( `labels.votePoints` )}</th>
                    <th scope="col" rowspan="2" class={classes.commentMark}><Icon name="comment" /><span class="visuallyHidden">{t( `labels.commentColumn` )}</span></th>
                  </tr>

                  <tr>
                    {#each columns.quality as category, index (category.id)}
                      <th scope="col" class={[ !index && classes.isGroupStart ]}>{category.name} <span class={classes.weight}>×{numberFormat.format( results.formula.qualityWeights[ category.id ] ?? 0 )}</span></th>
                    {/each}
                    <th scope="col">Σ</th>
                    {#each columns.factors as category, index (category.id)}
                      <th scope="col" class={[ !index && classes.isGroupStart ]}>{category.name}</th>
                    {/each}
                  </tr>
                </thead>

                <tbody>
                  {#each result.votes as vote (vote.voterId)}
                    {@const comment = voterComments.get( vote.voterId )?.[ result.gameId ]}

                    <tr class={[ vote.isSelf && classes.isSelf, comment && classes.hasComment ]}>
                      <th scope="row" class={classes.voter}>{voterNames.get( vote.voterId ) ?? `#${vote.voterId}`}{#if vote.isSelf}<span class={classes.selfNote}>{t( `labels.notCounted` )}</span>{/if}</th>

                      {#each columns.quality as category, index (category.id)}
                        {@const rating = vote.ratings[ category.id ]}
                        {@const points = vote.qualityPoints[ category.id ] ?? 0}
                        {@const rank = rating && rankRating( category, rating.level, rating.levelSize - rating.position )}

                        <td class={[ index ? classes.isPlus : classes.isGroupStart, rank && RANK_CLASSES[ rank ] ]} title={rating && explainPoints( rating, category.id, points, results.formula )}>
                          {#if rating}<small class={classes.rating}>{formatRating( rating )}</small>{/if}
                          <span class={classes.value}>{Math.round( points )}</span>
                        </td>
                      {/each}

                      <td class={[ classes.isEquals, classes.number, classes.isSubtotal ]}>{Math.round( vote.quality )}</td>

                      {#each columns.factors as category, index (category.id)}
                        {@const rating = vote.ratings[ category.id ]}
                        {@const factor = vote.factors[ category.id ] ?? 1}
                        {@const isRules = category.id === `rules`}
                        {@const isReplaced = isRules && !!result.violation}
                        {@const rank = rating && rankRating( category, rating.level, rating.levelSize - rating.position )}

                        <td class={[ classes.isTimes, !index && classes.isGroupStart, isReplaced && classes.isReplaced, rank && RANK_CLASSES[ rank ] ]} title={isReplaced ? t( `phrases.violationReplaces` ) : rating && explainFactor( rating, category.id, factor, results.formula )}>
                          {#if rating}<small class={[ classes.rating, isRules && vote.isReport && classes.isReport ]}>{formatRating( rating )}</small>{/if}
                          <span class={classes.value}>{numberFormat.format( factor )}</span>
                        </td>
                      {/each}

                      <td class={[ classes.isEquals, classes.isGroupStart, classes.number, classes.isPoints ]}>{Math.round( vote.points )}</td>
                      <td class={classes.commentMark}>{#if comment}<Icon name="comment" />{/if}</td>
                    </tr>

                    {#if comment}
                      <tr class={[ classes.commentRow, vote.isSelf && classes.isSelf ]}>
                        <td class={classes.voter}></td>
                        <td colspan={columns.quality.length + 1} class={classes.isGroupStart}><p class={classes.comment}>{comment}</p></td>
                        <td colspan={columns.factors.length} class={classes.isGroupStart}></td>
                        <td class={classes.isGroupStart}></td>
                        <td></td>
                      </tr>
                    {/if}
                  {/each}
                </tbody>

                <tfoot>
                  <tr>
                    <th scope="row" colspan={columns.quality.length + columns.factors.length + 2}>
                      {#if result.violation}
                        {t( `labels.totalWithViolation`, { sum } )} <span class={classes.penalty}>{t( `labels.penalty`, { factor:numberFormat.format( result.violationFactor ) } )}</span>
                      {:else}
                        {t( `labels.total`, { sum } )}
                      {/if}
                    </th>
                    <td class={[ classes.isGroupStart, classes.number, classes.isPoints ]}>{result.score}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </details>
        {/if}
      {/each}
    </div>

    {#if sympathies.length}
      <h3 class={classes.heading}>{t( `headings.sympathies` )}</h3>

      <div class={classes.scroll}>
        <table class={classes.table}>
          <thead>
            <tr>
              <th scope="col">{t( `labels.voter` )}</th>
              <th scope="col">{t( `labels.highestGrade` )}</th>
              <th scope="col">{t( `labels.lowestGrade` )}</th>
              <th scope="col" class={classes.number}>{t( `labels.spread` )}</th>
            </tr>
          </thead>

          <tbody>
            {#each sympathies as { voterId, highest, lowest } (voterId)}
              <tr>
                <th scope="row">{voterNames.get( voterId ) ?? `#${voterId}`}</th>
                <td>{highest && formatGrade( highest.gameId, highest.points )}</td>
                <td>{lowest && formatGrade( lowest.gameId, lowest.points )}</td>
                <td class={classes.number}>{highest && lowest ? highest.points - lowest.points : 0}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
{/if}
