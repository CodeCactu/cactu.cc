import fs from "node:fs/promises"
import { createImageFileName, type CompressedImage } from "@lib/images"
import { createAvatarUri } from "@fet/auth/account"
import db from "@/db"

export type GameId = string & { readonly [ gameIdBrand ]: true }
declare const gameIdBrand:unique symbol

export type JamGame = {
  /** Given by the database, never reused (not even after a deletion) */
  id: number
  editionNumber: number
  /** Unique within its edition */
  slug: string
  createdAt: Date
  authorAccountId: number
  name: string
  description: null | string
  links: [ GameLink, ...GameLink[] ]
  /** In `THUMBNAILS_PATH` */
  thumbnailFile: null | string
  /** The SHA-256 (hex) of the thumbnail's uploaded file, before compression: tells whether a file sent again is the same */
  thumbnailSourceHash: null | string
}

export type GameToSave = Pick<JamGame, `slug` | `authorAccountId` | `name` | `description` | `links`>

export type GameLink = { kind: GameLinkKind, uri: string }

type SerializedGameWithAuthor = Omit<JamGame, `links` | `createdAt`> & {
  linksJson: string
  createdAt: string
  authorName: string
  authorAvatarFile: null | string
}

/**
 * What a game's link can lead to: a download (for any system, or for one), or the game played in the browser. A new kind is
 * one more entry here and its button's text in the frontend's translation (`gameLinks.<kind>`; without one it says "Pobierz")
 */
export const GAME_LINK_KINDS = [ `download`, `downloadWindows`, `downloadLinux`, `downloadMac`, `play` ] as const
export type GameLinkKind = typeof GAME_LINK_KINDS[ number ]

export const GAME_SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

const THUMBNAILS_PATH = `./uploads/games/thumbnails`

db.run( `
  CREATE TABLE IF NOT EXISTS jamGames (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    createdAt           TEXT DEFAULT CURRENT_TIMESTAMP,
    updatedAt           TEXT DEFAULT CURRENT_TIMESTAMP,
    editionNumber       INTEGER NOT NULL,
    slug                TEXT NOT NULL,
    authorAccountId     INTEGER NOT NULL REFERENCES accounts (id),
    name                TEXT NOT NULL,
    description         TEXT,
    linksJson           TEXT NOT NULL,
    thumbnailFile       TEXT,
    thumbnailSourceHash TEXT,
    UNIQUE (editionNumber, slug)
  ) STRICT
` )

const getEditionGamesQuery = db.prepare( `
  SELECT g.*, a.name AS authorName, a.avatarFile AS authorAvatarFile
  FROM jamGames g
  JOIN accounts a ON a.id = g.authorAccountId
  WHERE g.editionNumber = ?
  ORDER BY g.createdAt, g.id
` )
const getThumbnailFileQuery = db.prepare( `SELECT id, thumbnailFile FROM jamGames WHERE editionNumber = $editionNumber AND slug = $slug` )
const setThumbnailFileQuery = db.prepare( `UPDATE jamGames SET thumbnailFile = $thumbnailFile, thumbnailSourceHash = $thumbnailSourceHash, updatedAt = CURRENT_TIMESTAMP WHERE id = $id` )
const getEditionSlugsQuery = db.prepare( `SELECT slug, thumbnailFile, thumbnailSourceHash FROM jamGames WHERE editionNumber = ?` )
const deleteGameQuery = db.prepare( `DELETE FROM jamGames WHERE editionNumber = $editionNumber AND slug = $slug` )

// A game saved again (the same slug in the same edition) is updated, keeping its id and its thumbnail; only a new one is
// inserted (an upsert would take an id from the sequence on every save, so the ids would grow with every run)
const updateGameQuery = db.prepare( `
  UPDATE jamGames SET
    updatedAt    = CURRENT_TIMESTAMP,
    authorAccountId = $authorAccountId,
    name         = $name,
    description  = $description,
    linksJson    = $linksJson
  WHERE editionNumber = $editionNumber AND slug = $slug
  RETURNING id
` )
const insertGameQuery = db.prepare( `
  INSERT INTO jamGames (editionNumber, slug, authorAccountId, name, description, linksJson)
  VALUES ($editionNumber, $slug, $authorAccountId, $name, $description, $linksJson)
  RETURNING id
` )

/** In the order they were added; games added together keep their list's order */
export function getEditionGames( editionNumber:number ) {
  const games = getEditionGamesQuery.all( editionNumber ) as SerializedGameWithAuthor[]

  return games.map( presentGame )
}

/**
 * Makes the edition's games what `games` lists: a listed game is saved over by its slug (keeping its id, thumbnail and
 * `createdAt`), a new one is added (in the list's order), a game missing from the list is deleted with its thumbnail (its
 * votes and comments stay). All of it, or nothing. Gives the saved games' ids by slug, and the deleted games' slugs
 */
export async function saveEditionGames( editionNumber:number, games:GameToSave[] ) {
  const listedSlugs = new Set( games.map( game => game.slug ) )
  const deletedGames = (getEditionSlugsQuery.all( editionNumber ) as Pick<JamGame, `slug` | `thumbnailFile`>[]).filter( game => !listedSlugs.has( game.slug ) )
  const ids:Record<string, number> = {}

  const save = db.transaction( () => {
    for (const game of games) {
      const params = {
        $editionNumber: editionNumber,
        $slug: game.slug,
        $authorAccountId: game.authorAccountId,
        $name: game.name,
        $description: game.description,
        $linksJson: JSON.stringify( game.links ),
      }
      const saved = (updateGameQuery.get( params ) ?? insertGameQuery.get( params )) as Pick<JamGame, `id`>

      ids[ game.slug ] = saved.id
    }

    for (const { slug } of deletedGames) deleteGameQuery.run({ $editionNumber:editionNumber, $slug:slug })
  } )

  save()
  for (const { thumbnailFile } of deletedGames) await deleteThumbnailFile( thumbnailFile )

  return { ids, deletedSlugs:deletedGames.map( game => game.slug ) }
}

/**
 * Replaces the thumbnail of a game of the edition (the old file is deleted), remembering `sourceHash`, the hash of the file it was
 * compressed from; false when the edition has no such game. The same image saved again keeps its file: it is named by its content
 */
export async function saveGameThumbnail( editionNumber:number, slug:string, image:CompressedImage, sourceHash:string ) {
  const game = getThumbnailFileQuery.get({ $editionNumber:editionNumber, $slug:slug }) as Pick<JamGame, `id` | `thumbnailFile`> | null
  if (!game) return false

  const thumbnailFile = createImageFileName( game.id, image )
  const isNewFile = thumbnailFile !== game.thumbnailFile

  if (isNewFile) await Bun.write( `${THUMBNAILS_PATH}/${thumbnailFile}`, image.bytes )
  setThumbnailFileQuery.run({ $id:game.id, $thumbnailFile:thumbnailFile, $thumbnailSourceHash:sourceHash })
  if (isNewFile) await deleteThumbnailFile( game.thumbnailFile )

  return true
}

/**
 * The slugs of the edition's games whose thumbnail was not uploaded from the file `sourceHashes` names by slug (a game without
 * a thumbnail included); a game missing from `sourceHashes` is not checked
 */
export function findOutdatedThumbnails( editionNumber:number, sourceHashes:Map<string, string> ) {
  const games = getEditionSlugsQuery.all( editionNumber ) as Pick<JamGame, `slug` | `thumbnailSourceHash`>[]

  return games.filter( game => sourceHashes.has( game.slug ) && game.thumbnailSourceHash !== sourceHashes.get( game.slug ) ).map( game => game.slug )
}

export async function getGameThumbnail( editionNumber:number, slug:string ) {
  const game = getThumbnailFileQuery.get({ $editionNumber:editionNumber, $slug:slug }) as Pick<JamGame, `thumbnailFile`> | null
  if (!game?.thumbnailFile) return null

  const file = Bun.file( `${THUMBNAILS_PATH}/${game.thumbnailFile}` )
  if (!await file.exists()) return null

  return file
}

function presentGame( game:SerializedGameWithAuthor ) {
  return {
    id: `${game.id}` as GameId,
    slug: game.slug,
    name: game.name,
    description: game.description,
    links: JSON.parse( game.linksJson ) as JamGame[`links`],
    author: { id:game.authorAccountId, name:game.authorName, avatarUri:createAvatarUri( game.authorAccountId, game.authorAvatarFile ) },
    // The file is named by its content, so a new thumbnail gets a new address and each one can be cached for good
    thumbnailUri: game.thumbnailFile && `/api/v1/gamejams/${game.editionNumber}/games/${game.slug}/thumbnail?v=${game.thumbnailFile}`,
  }
}

async function deleteThumbnailFile( thumbnailFile:null | string ) {
  if (!thumbnailFile) return

  await fs.rm( `${THUMBNAILS_PATH}/${thumbnailFile}`, { force:true } )
}
