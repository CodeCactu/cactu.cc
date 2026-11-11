import db from "@/db"
import type { GameId } from "./games"

export type CategoryName = string
export type UserVotes = Record<CategoryName, Record<string, GameId[]>>

type SerializedUserVotes = {
  editionNumber: number
  userId: number
  updatedAt: string
  votesJson: string
}

db.run( `
  CREATE TABLE IF NOT EXISTS jamVotes (
    editionNumber INTEGER NOT NULL,
    userId        INTEGER NOT NULL,
    updatedAt     DATETIME DEFAULT CURRENT_TIMESTAMP,
    votesJson     TEXT NOT NULL,
    PRIMARY KEY (editionNumber, userId)
  )
` )

const getAllVotesQuery = db.prepare( `SELECT userId, votesJson FROM jamVotes WHERE editionNumber = ?` )
const getVotesQuery = db.prepare( `SELECT votesJson FROM jamVotes WHERE editionNumber = $editionNumber AND userId = $userId` )
const saveVotesQuery = db.prepare( `
  INSERT INTO jamVotes (editionNumber, userId, votesJson)
  VALUES ($editionNumber, $userId, $votes)
  ON CONFLICT(editionNumber, userId) DO UPDATE SET
    updatedAt = CURRENT_TIMESTAMP,
    votesJson = $votes
` )

export function getUserVotes( editionNumber:number, userId:number ) {
  const serialized = getVotesQuery.get({ $editionNumber:editionNumber, $userId:userId }) as Pick<SerializedUserVotes, `votesJson`> | null
  const userVotes:UserVotes = serialized ? JSON.parse( serialized.votesJson ) : {}

  return userVotes
}

export function getAllVotes( editionNumber:number ) {
  const serializedVotes = getAllVotesQuery.all( editionNumber ) as Pick<SerializedUserVotes, `userId` | `votesJson`>[]
  const allVotes:Record<number, UserVotes> = {}

  for (const serialized of serializedVotes) {
    allVotes[ serialized.userId ] = JSON.parse( serialized.votesJson )
  }

  return allVotes
}

export function saveVotes( editionNumber:number, userId:number, votes:UserVotes ) {
  saveVotesQuery.run({ $editionNumber:editionNumber, $userId:userId, $votes:JSON.stringify( votes ) })
}
