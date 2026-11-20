import crypto from "node:crypto"
import db from "@/db"
import "@fet/auth/account" // Its table references accounts, which must be created first.

/** Without the look-alikes 0, O, 1, I and L */
const CODE_ALPHABET = `23456789ABCDEFGHJKMNPQRSTUVWXYZ`
const CODE_LENGTH = 8
const CODE_LIFETIME_MS = 5 * 60 * 1000

db.run( `
  CREATE TABLE IF NOT EXISTS loginCodes (
    codeHash  TEXT PRIMARY KEY,
    accountId INTEGER NOT NULL UNIQUE REFERENCES accounts (id) ON DELETE CASCADE,
    expiresAt TEXT NOT NULL
  ) STRICT
` )

const replaceQuery = db.prepare( `INSERT OR REPLACE INTO loginCodes (codeHash, accountId, expiresAt) VALUES ($codeHash, $accountId, $expiresAt)` )
const redeemQuery = db.prepare( `DELETE FROM loginCodes WHERE codeHash = $codeHash AND expiresAt > $now RETURNING accountId` )
const deleteOutdatedQuery = db.prepare( `DELETE FROM loginCodes WHERE expiresAt <= ?` )

export function createLoginCode( accountId:number ) {
  const code = Array.from( { length:CODE_LENGTH }, () => CODE_ALPHABET[ crypto.randomInt( CODE_ALPHABET.length ) ] ).join( `` )
  const expiresAt = new Date( Date.now() + CODE_LIFETIME_MS )

  replaceQuery.run({ $codeHash:hashCode( code ), $accountId:accountId, $expiresAt:expiresAt.toISOString() })

  return { code:`${code.slice( 0, 4 )}-${code.slice( 4 )}`, expiresAt }
}

export function redeemLoginCode( code:string ) {
  const normalizedCode = code.toUpperCase().replaceAll( /[^0-9A-Z]/g, `` )
  if (normalizedCode.length !== CODE_LENGTH) return null

  const row = redeemQuery.get({ $codeHash:hashCode( normalizedCode ), $now:new Date().toISOString() }) as { accountId: number } | null
  return row?.accountId ?? null
}

function hashCode( code:string ) {
  return crypto.createHash( `sha256` ).update( code ).digest( `hex` )
}

deleteOutdatedQuery.run( new Date().toISOString() )
setInterval( () => deleteOutdatedQuery.run( new Date().toISOString() ), CODE_LIFETIME_MS )
