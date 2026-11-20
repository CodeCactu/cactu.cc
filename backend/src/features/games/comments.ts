import db from "@/db"
import type { GameId } from "./games"
import "@fet/auth/account" // Its table references accounts, which must be created first.

export type AccountComments = Record<GameId, string>

type SerializedComment = {
  editionNumber: number
  accountId: number
  gameId: GameId
  comment: string
  updatedAt: string
}

db.run( `
  CREATE TABLE IF NOT EXISTS jamComments (
    editionNumber INTEGER NOT NULL,
    accountId     INTEGER NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    gameId        TEXT NOT NULL,
    comment       TEXT NOT NULL,
    updatedAt     TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (editionNumber, accountId, gameId)
  ) STRICT
` )

const getAllCommentsQuery = db.prepare( `SELECT accountId, gameId, comment FROM jamComments WHERE editionNumber = ?` )
const getCommentsQuery = db.prepare( `SELECT gameId, comment FROM jamComments WHERE editionNumber = $editionNumber AND accountId = $accountId` )
const deleteCommentQuery = db.prepare( `DELETE FROM jamComments WHERE editionNumber = $editionNumber AND accountId = $accountId AND gameId = $gameId` )
const saveCommentQuery = db.prepare( `
  INSERT INTO jamComments (editionNumber, accountId, gameId, comment)
  VALUES ($editionNumber, $accountId, $gameId, $comment)
  ON CONFLICT(editionNumber, accountId, gameId) DO UPDATE SET
    updatedAt = CURRENT_TIMESTAMP,
    comment   = $comment
` )

export function getAccountComments( editionNumber:number, accountId:number ) {
  const serializedComments = getCommentsQuery.all({ $editionNumber:editionNumber, $accountId:accountId }) as Pick<SerializedComment, `gameId` | `comment`>[]
  const accountComments:AccountComments = {}

  for (const serialized of serializedComments) {
    accountComments[ serialized.gameId ] = serialized.comment
  }

  return accountComments
}

export function getAllComments( editionNumber:number ) {
  const serializedComments = getAllCommentsQuery.all( editionNumber ) as Pick<SerializedComment, `accountId` | `gameId` | `comment`>[]
  const allComments:Record<number, AccountComments> = {}

  for (const serialized of serializedComments) {
    allComments[ serialized.accountId ] ??= {}
    allComments[ serialized.accountId ][ serialized.gameId ] = serialized.comment
  }

  return allComments
}

/** An empty comment deletes the saved one */
export function saveComment( editionNumber:number, accountId:number, gameId:GameId, comment:string ) {
  const trimmedComment = comment.trim()
  const params = { $editionNumber:editionNumber, $accountId:accountId, $gameId:gameId }

  if (!trimmedComment) return deleteCommentQuery.run( params )

  saveCommentQuery.run({ ...params, $comment:trimmedComment })
}
