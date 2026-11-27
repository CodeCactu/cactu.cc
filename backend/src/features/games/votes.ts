import { createAvatarUri } from "@fet/auth/account"
import db from "@/db"
import { getAllComments, type AccountComments } from "./comments"
import type { GameId } from "./games"

export type CategoryName = string
export type AccountVotes = Record<CategoryName, Record<string, GameId[]>>

type SerializedAccountVotes = {
  editionNumber: number
  accountId: number
  updatedAt: string
  votesJson: string
}

type SerializedVoter = {
  accountId: number
  accountName: string
  accountAvatarFile: null | string
  votesJson: null | string
  updatedAt: string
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

// Everyone with votes or comments in the edition (comments alone too), with the time of their latest change of either
const getEditionVotersQuery = db.prepare( `
  SELECT a.id AS accountId, a.name AS accountName, a.avatarFile AS accountAvatarFile, v.votesJson,
    max( coalesce( v.updatedAt, '' ), coalesce( c.updatedAt, '' ) ) AS updatedAt
  FROM accounts a
  LEFT JOIN jamVotes v ON v.accountId = a.id AND v.editionNumber = $editionNumber
  LEFT JOIN (
    SELECT accountId, max( updatedAt ) AS updatedAt FROM jamComments WHERE editionNumber = $editionNumber GROUP BY accountId
  ) c ON c.accountId = a.id
  WHERE v.accountId IS NOT NULL OR c.accountId IS NOT NULL
  ORDER BY a.name COLLATE NOCASE, a.id
` )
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

/** Everyone who voted or commented in the edition, by the account's name */
export function getEditionVoters( editionNumber:number ) {
  const serializedVoters = getEditionVotersQuery.all({ $editionNumber:editionNumber }) as SerializedVoter[]
  const comments = getAllComments( editionNumber )

  return serializedVoters.map( serialized => ({
    account: { id:serialized.accountId, name:serialized.accountName, avatarUri:createAvatarUri( serialized.accountId, serialized.accountAvatarFile ) },
    // SQLite's CURRENT_TIMESTAMP: UTC, without the zone
    updatedAt: new Date( `${serialized.updatedAt.replace( ` `, `T` )}Z` ).toISOString(),
    votes: (serialized.votesJson ? JSON.parse( serialized.votesJson ) : {}) as AccountVotes,
    comments: comments[ serialized.accountId ] ?? {} as AccountComments,
  }) )
}

export function saveVotes( editionNumber:number, accountId:number, votes:AccountVotes ) {
  saveVotesQuery.run({ $editionNumber:editionNumber, $accountId:accountId, $votes:JSON.stringify( votes ) })
}
