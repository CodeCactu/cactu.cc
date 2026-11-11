<script lang="ts">
  import { createTranslator } from "@fet/translation"
  import { Icon, type IconName } from "@fet/icons"
  import { clientConfig } from "@/config.client"
  import { findRating, type Votes } from "./votes"
  import translation from "./_translation"
  import GameThumb from "./GameThumb.svelte"
  import classes from "./GameCard.module.css"
  import type { CactuJamGame, CactuJamGameLink } from "@fet/backends/cactu"
  import type { JamCategory } from "./categories"
  import type { GuideMode } from "./Guide.svelte"

  /**
   * A game's card, open while `game` is given: over the instruction (anchored to it), or as a sheet on narrow screens. It
   * stays open while dragging, so a game can be read while it is rated; a click outside it closes it (VotingBoard). It votes too: a row of ratings for every category,
   * lowest to highest like the tables' rows read, a way to vote without dragging (and with a keyboard); a pressed rating
   * pressed again takes the vote back
   */
  let { game, categories, votes, mode, comment, onRate, onComment, onClose }:{
    game: null | CactuJamGame
    categories: JamCategory[]
    votes: Votes
    mode: GuideMode
    comment: string
    onRate: (categoryId:string, rating:number) => void
    onComment: (comment:string) => void
    onClose: () => void
  } = $props()

  const t = createTranslator( translation )
  const id = $props.id()

  let card = $state<HTMLElement>()

  const links = $derived( !game ? [] : describeLinks( game.links ) )

  // Manual, not light-dismissed: a press elsewhere (another game, a drag) must not close it
  $effect( () => {
    const isOpen = card?.matches( `:popover-open` )

    if (game && !isOpen) card?.showPopover()
    if (!game && isOpen) card?.hidePopover()
  } )

  /** The game's links as buttons: their kind's text (a download's for a kind without one), numbered when a kind repeats */
  function describeLinks( gameLinks:CactuJamGameLink[] ) {
    const kindCounts = Map.groupBy( gameLinks, link => link.kind )

    return gameLinks.map( link => {
      const key = `gameLinks.${link.kind}`
      const text = t.has( key ) ? t( key ) : t( `gameLinks.download` )
      const sameKind = kindCounts.get( link.kind )!
      const icon:IconName = link.kind === `play` ? `play` : `download`

      return { uri:link.uri, icon, text:sameKind.length > 1 ? `${text} ${sameKind.indexOf( link ) + 1}` : text }
    } )
  }
</script>

<article class={classes.card} popover="manual" aria-labelledby="{id}-title" data-game-card bind:this={card}>
  {#if game}
    <header class={classes.head}>
      <GameThumb {game} class={classes.thumb} />

      <div class={classes.title}>
        <h3 class={classes.name} id="{id}-title">{game.name}</h3>
        <p class={classes.author}>
          {#if game.author.avatarUri}
            <img class={classes.portrait} src={clientConfig.BACKEND_ORIGIN + game.author.avatarUri} alt="" />
          {:else}
            <span class={[ classes.portrait, classes.isLetter ]} aria-hidden="true">{game.author.name.slice( 0, 1 ).toLowerCase()}</span>
          {/if}
          <span>{game.author.name}</span>
        </p>
      </div>

      <button class={classes.close} type="button" aria-label={t( `actions.closeCard` )} onclick={onClose}><Icon name="close" /></button>
    </header>

    {#if game.description}
      <p class={classes.text}>{game.description}</p>
    {:else}
      <p class={[ classes.text, classes.isEmpty ]}>{t( `phrases.noDescription` )}</p>
    {/if}

    <div class={classes.gameLinks}>
      {#each links as link, index (index)}
        <a class={classes.gameLink} href={link.uri} target="_blank" rel="noopener noreferrer"><Icon name={link.icon} />{link.text}</a>
      {/each}
    </div>

    {#if mode === `voter`}
      <section class={classes.votes}>
        <h4 class={classes.label}>{t( `labels.yourRatings` )}</h4>

        <ol class={classes.voteList}>
          {#each categories as category (category.id)}
            {@const rating = findRating( votes, category.id, game.id )}
            <li class={classes.vote}>
              <span>{category.name}</span>
              <span class={classes.segments} role="group" aria-label={category.name}>
                {#each category.tiers.toReversed() as tier (tier.rating)}
                  <button type="button" aria-pressed={tier.rating === rating} title={tier.text} onclick={() => onRate( category.id, tier.rating )}>{tier.rating}</button>
                {/each}
              </span>
            </li>
          {/each}
        </ol>
      </section>

      <label class={classes.comment}>
        <span class={classes.label}>{t( `labels.comment` )}</span>
        <textarea rows="3" placeholder={t( `labels.commentPlaceholder` )} value={comment} oninput={event => onComment( event.currentTarget.value )}></textarea>
      </label>
    {:else if mode === `guest`}
      <p class={classes.login}>{t( `phrases.cardLogin` )}</p>
    {/if}
  {/if}
</article>
