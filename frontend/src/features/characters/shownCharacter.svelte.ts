import { applyTint } from "@fet/theme"
import { getTint, getTrailRamp } from "./worlds"
import { CHARACTER_IDS, isCharacterId, type CharacterId } from "./characters"

/** The URL parameter of the chosen character, so a choice survives a refresh and travels with links */
export const CHARACTER_PARAM = `character`

/** Where the shown character is kept for the session, so every page shows the one the home page showed */
export const SHOWN_CHARACTER_KEY = `cactu.shownCharacter`

const isBrowser = typeof window !== `undefined`
const chosenOnLoad = !isBrowser ? null : parseCharacterId( new URLSearchParams( location.search ).get( CHARACTER_PARAM ) )
const drawnOnLoad = !isBrowser ? null : parseCharacterId( document.documentElement.dataset.tint ?? null )

let chosenId = $state<CharacterId | null>( chosenOnLoad )

/**
 * There's no default character. Without one chosen, the home page shows a random one on every load, and other pages the
 * one kept for the session (a random one on the session's first page). The tint script in <head> (`createTintScript`)
 * has picked it already, before the first paint, and left it in `<html data-tint>`
 */
let shownId = $state<CharacterId>( chosenOnLoad ?? drawnOnLoad ?? pickRandomCharacter() )

/**
 * The character whose colours the page shows (and whose worlds it draws), and the character the user chose, if any.
 * Showing a character tints the page and keeps it for the session; choosing one also puts it in the URL
 */
export const shownCharacter = {
  get id() {
    return shownId
  },

  get chosen() {
    return chosenId
  },

  get trailRamp() {
    return getTrailRamp( shownId )
  },

  show( id:CharacterId ) {
    shownId = id
    applyTint( getTint( id ) )
    sessionStorage.setItem( SHOWN_CHARACTER_KEY, id )
  },

  choose( id:CharacterId | null ) {
    const url = new URL( location.href )

    chosenId = id

    if (id) url.searchParams.set( CHARACTER_PARAM, id )
    else url.searchParams.delete( CHARACTER_PARAM )

    history.replaceState( null, ``, url )
  },

  /** A link to a page of this site that keeps the chosen character */
  linkTo( path:string ) {
    return chosenId ? `${path}?${CHARACTER_PARAM}=${chosenId}` : path
  },
}

function parseCharacterId( value:string | null ) {
  return isCharacterId( value ) ? value : null
}

function pickRandomCharacter() {
  return CHARACTER_IDS[ Math.floor( Math.random() * CHARACTER_IDS.length ) ]!
}
