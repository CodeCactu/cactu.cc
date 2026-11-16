import { createHash, randomInt } from "node:crypto"
import db from "@/db"

/** Without the look-alikes 0, O, 1, I and L */
const CODE_ALPHABET = `23456789ABCDEFGHJKMNPQRSTUVWXYZ`
const CODE_LENGTH = 8
const CODE_LIFETIME_MS = 5 * 60 * 1000

db.run( `
  CREATE TABLE IF NOT EXISTS loginCodes (
    codeHash  TEXT PRIMARY KEY,
    userId    INTEGER NOT NULL UNIQUE,
    expiresAt TEXT NOT NULL
  )
` )

const replaceQuery = db.prepare( `INSERT OR REPLACE INTO loginCodes (codeHash, userId, expiresAt) VALUES ($codeHash, $userId, $expiresAt)` )
const redeemQuery = db.prepare( `DELETE FROM loginCodes WHERE codeHash = $codeHash AND expiresAt > $now RETURNING userId` )
const deleteOutdatedQuery = db.prepare( `DELETE FROM loginCodes WHERE expiresAt <= ?` )

export function createLoginCode( userId:number ) {
  const code = Array.from( { length:CODE_LENGTH }, () => CODE_ALPHABET[ randomInt( CODE_ALPHABET.length ) ] ).join( `` )
  const expiresAt = new Date( Date.now() + CODE_LIFETIME_MS )

  replaceQuery.run({ $codeHash:hashCode( code ), $userId:userId, $expiresAt:expiresAt.toISOString() })

  return { code:`${code.slice( 0, 4 )}-${code.slice( 4 )}`, expiresAt }
}

export function redeemLoginCode( code:string ) {
  const normalizedCode = code.toUpperCase().replaceAll( /[^0-9A-Z]/g, `` )
  if (normalizedCode.length !== CODE_LENGTH) return null

  const row = redeemQuery.get({ $codeHash:hashCode( normalizedCode ), $now:new Date().toISOString() }) as { userId: number } | null
  return row?.userId ?? null
}

function hashCode( code:string ) {
  return createHash( `sha256` ).update( code ).digest( `hex` )
}

deleteOutdatedQuery.run( new Date().toISOString() )
setInterval( () => deleteOutdatedQuery.run( new Date().toISOString() ), CODE_LIFETIME_MS )
