import db from "@/db"
import type { GameId } from "./games"
import "@fet/auth/account" // Its table references accounts, which must be created first.

export type CategoryName = string
export type AccountVotes = Record<CategoryName, Record<string, GameId[]>>

type SerializedAccountVotes = {
  editionNumber: number
  accountId: number
  updatedAt: string
  votesJson: string
}

db.run( `
  CREATE TABLE IF NOT EXISTS jamVotes (
    editionNumber INTEGER NOT NULL,
    accountId     INTEGER NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    updatedAt     TEXT DEFAULT CURRENT_TIMESTAMP,
    votesJson     TEXT NOT NULL,
    PRIMARY KEY (editionNumber, accountId)
  ) STRICT
` )

const getAllVotesQuery = db.prepare( `SELECT accountId, votesJson FROM jamVotes WHERE editionNumber = ?` )
const getVotesQuery = db.prepare( `SELECT votesJson FROM jamVotes WHERE editionNumber = $editionNumber AND accountId = $accountId` )
const saveVotesQuery = db.prepare( `
  INSERT INTO jamVotes (editionNumber, accountId, votesJson)
  VALUES ($editionNumber, $accountId, $votes)
  ON CONFLICT(editionNumber, accountId) DO UPDATE SET
    updatedAt = CURRENT_TIMESTAMP,
    votesJson = $votes
` )

export function getAccountVotes( editionNumber:number, accountId:number ) {
  const serialized = getVotesQuery.get({ $editionNumber:editionNumber, $accountId:accountId }) as Pick<SerializedAccountVotes, `votesJson`> | null
  const accountVotes:AccountVotes = serialized ? JSON.parse( serialized.votesJson ) : {}

  return accountVotes
}

export function getAllVotes( editionNumber:number ) {
  const serializedVotes = getAllVotesQuery.all( editionNumber ) as Pick<SerializedAccountVotes, `accountId` | `votesJson`>[]
  const allVotes:Record<number, AccountVotes> = {}

  for (const serialized of serializedVotes) {
    allVotes[ serialized.accountId ] = JSON.parse( serialized.votesJson )
  }

  return allVotes
}

export function saveVotes( editionNumber:number, accountId:number, votes:AccountVotes ) {
  saveVotesQuery.run({ $editionNumber:editionNumber, $accountId:accountId, $votes:JSON.stringify( votes ) })
}
