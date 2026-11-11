import db from "@/db"
import type { GameId } from "./games"

export type UserComments = Record<GameId, string>

type SerializedComment = {
  editionNumber: number
  userId: number
  gameId: GameId
  comment: string
  updatedAt: string
}

db.run( `
  CREATE TABLE IF NOT EXISTS jamComments (
    editionNumber INTEGER NOT NULL,
    userId        INTEGER NOT NULL,
    gameId        TEXT NOT NULL,
    comment       TEXT NOT NULL,
    updatedAt     DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (editionNumber, userId, gameId)
  )
` )

const getAllCommentsQuery = db.prepare( `SELECT userId, gameId, comment FROM jamComments WHERE editionNumber = ?` )
const getCommentsQuery = db.prepare( `SELECT gameId, comment FROM jamComments WHERE editionNumber = $editionNumber AND userId = $userId` )
const deleteCommentQuery = db.prepare( `DELETE FROM jamComments WHERE editionNumber = $editionNumber AND userId = $userId AND gameId = $gameId` )
const saveCommentQuery = db.prepare( `
  INSERT INTO jamComments (editionNumber, userId, gameId, comment)
  VALUES ($editionNumber, $userId, $gameId, $comment)
  ON CONFLICT(editionNumber, userId, gameId) DO UPDATE SET
    updatedAt = CURRENT_TIMESTAMP,
    comment   = $comment
` )

export function getUserComments( editionNumber:number, userId:number ) {
  const serializedComments = getCommentsQuery.all({ $editionNumber:editionNumber, $userId:userId }) as Pick<SerializedComment, `gameId` | `comment`>[]
  const userComments:UserComments = {}

  for (const serialized of serializedComments) {
    userComments[ serialized.gameId ] = serialized.comment
  }

  return userComments
}

export function getAllComments( editionNumber:number ) {
  const serializedComments = getAllCommentsQuery.all( editionNumber ) as Pick<SerializedComment, `userId` | `gameId` | `comment`>[]
  const allComments:Record<number, UserComments> = {}

  for (const serialized of serializedComments) {
    allComments[ serialized.userId ] ??= {}
    allComments[ serialized.userId ][ serialized.gameId ] = serialized.comment
  }

  return allComments
}

/** An empty comment deletes the saved one */
export function saveComment( editionNumber:number, userId:number, gameId:GameId, comment:string ) {
  const trimmedComment = comment.trim()
  const params = { $editionNumber:editionNumber, $userId:userId, $gameId:gameId }

  if (!trimmedComment) return deleteCommentQuery.run( params )

  saveCommentQuery.run({ ...params, $comment:trimmedComment })
}
