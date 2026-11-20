import crypto from "node:crypto"
import db from "@/db"
import "@fet/auth/account" // Its table references accounts, which must be created first.

export const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000

db.run( `
  CREATE TABLE IF NOT EXISTS sessions (
    tokenHash TEXT PRIMARY KEY,
    accountId INTEGER NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    expiresAt TEXT NOT NULL
  ) STRICT
` )
db.run( `CREATE INDEX IF NOT EXISTS sessionsByAccount ON sessions (accountId)` )

/** Only the token's hash is stored, so a copy of the database logs no one in */
export class Session {
  static readonly #insertQuery = db.prepare( `INSERT INTO sessions (tokenHash, accountId, expiresAt) VALUES ($tokenHash, $accountId, $expiresAt)` )
  static readonly #extendQuery = db.prepare( `
    UPDATE sessions SET expiresAt = $expiresAt
    WHERE tokenHash = $tokenHash AND expiresAt > $now
    RETURNING accountId
  ` )
  static readonly #deleteQuery = db.prepare( `DELETE FROM sessions WHERE tokenHash = ?` )
  static readonly #deleteOutdatedQuery = db.prepare( `DELETE FROM sessions WHERE expiresAt <= ?` )

  expiresAt = new Date( Date.now() + SESSION_LIFETIME_MS )

  constructor(
    public token:string,
    public accountId:number,
  ) {}

  static create( accountId:number ) {
    const session = new Session( crypto.randomBytes( 32 ).toString( `base64url` ), accountId )
    Session.#insertQuery.run({ $tokenHash:hashToken( session.token ), $accountId:accountId, $expiresAt:session.expiresAt.toISOString() })

    return session
  }

  /** The live session of the token, its expiration moved forward */
  static get( token:string ) {
    const expiresAt = new Date( Date.now() + SESSION_LIFETIME_MS )
    const row = Session.#extendQuery.get({ $tokenHash:hashToken( token ), $expiresAt:expiresAt.toISOString(), $now:new Date().toISOString() }) as { accountId: number } | null

    return row && new Session( token, row.accountId )
  }

  static delete( token:string ) {
    Session.#deleteQuery.run( hashToken( token ) )
  }

  static deleteOutdated() {
    Session.#deleteOutdatedQuery.run( new Date().toISOString() )
  }
}

function hashToken( token:string ) {
  return crypto.createHash( `sha256` ).update( token ).digest( `hex` )
}

Session.deleteOutdated()
setInterval( () => Session.deleteOutdated(), 1000 * 60 * 15 )
