<script lang="ts">
  import { CHARACTERS, describeLocked, getCharacterPortrait, type CharacterId, type LockedCharacter } from "@fet/characters"
  import classes from "./CharacterList.module.css"

  let { ids, locked, chosen, onSelect }:{
    ids: CharacterId[]
    locked: LockedCharacter[]
    chosen: CharacterId | null
    onSelect: (id:CharacterId) => void
  } = $props()

  let list = $state<HTMLUListElement>()

  // The list (not the page) scrolls so the chosen character is in its middle, once, when it appears
  $effect( () => {
    const selected = list?.querySelector<HTMLElement>( `[aria-pressed="true"]` )
    if (!list || !selected) return

    const isRow = getComputedStyle( list ).flexDirection === `row`

    if (isRow) list.scrollLeft = selected.offsetLeft - (list.clientWidth - selected.offsetWidth) / 2
    else list.scrollTop = selected.offsetTop - (list.clientHeight - selected.offsetHeight) / 2
  } )
</script>

<ul class={classes.roster} bind:this={list}>
  {#each ids as id (id)}
    {@const character = CHARACTERS[ id ]}
    {@const isSelected = id === chosen}
    <li>
      <button
        class={[ classes.member, isSelected && classes.isSelected ]}
        type="button"
        aria-pressed={isSelected}
        style:--character={character.world.glow}
        onclick={() => onSelect( id )}
      >
        <span class={classes.portrait}>
          {#await getCharacterPortrait( id ) then portrait}
            <img src={portrait} alt="" />
          {/await}
        </span>
        <b class={classes.name}>{character.name.toLowerCase()}</b>
      </button>
    </li>
  {/each}

  {#each locked as character (character.number)}
    {@const { name } = describeLocked( character )}
    <li>
      <div class={[ classes.member, classes.isLocked ]}>
        <span class={[ classes.portrait, classes.isUnknown ]}>?</span>
        <b class={classes.name}>{name.toLowerCase()}</b>
      </div>
    </li>
  {/each}
</ul>
