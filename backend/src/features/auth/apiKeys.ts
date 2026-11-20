import crypto from "node:crypto"
import db from "@/db"
import "@fet/auth/account" // Its table references accounts, which must be created first.

export type ApiKey = {
  id: number
  accountId: number
  label: string
  createdAt: string
  lastUsedAt: null | string
}

/** Lets secret scanners recognize a leaked key */
const API_KEY_PREFIX = `cactu_`
const LAST_USE_PRECISION_MS = 60 * 60 * 1000

db.run( `
  CREATE TABLE IF NOT EXISTS apiKeys (
    id         INTEGER PRIMARY KEY,
    keyHash    TEXT NOT NULL UNIQUE,
    accountId  INTEGER NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    label      TEXT NOT NULL,
    createdAt  TEXT NOT NULL,
    lastUsedAt TEXT
  ) STRICT
` )

const insertApiKeyQuery = db.prepare( `INSERT INTO apiKeys (keyHash, accountId, label, createdAt) VALUES ($keyHash, $accountId, $label, $createdAt) RETURNING id` )
const findApiKeyQuery = db.prepare( `SELECT id, accountId, lastUsedAt FROM apiKeys WHERE keyHash = ?` )
const updateLastUsedAtQuery = db.prepare( `UPDATE apiKeys SET lastUsedAt = $now WHERE id = $id` )
const getApiKeysQuery = db.prepare( `SELECT id, accountId, label, createdAt, lastUsedAt FROM apiKeys ORDER BY accountId, id` )
const deleteApiKeyQuery = db.prepare( `DELETE FROM apiKeys WHERE id = ? RETURNING id` )

/**
 * Creates a key acting as the account. Only its hash is stored: the key is returned once. A plain SHA-256 suffices, since a
 * random 32-byte key cannot be guessed, unlike a password
 */
export function createApiKey( accountId:number, label:string ) {
  const key = `${API_KEY_PREFIX}${crypto.randomBytes( 32 ).toString( `base64url` )}`
  const { id } = insertApiKeyQuery.get({ $keyHash:hashKey( key ), $accountId:accountId, $label:label, $createdAt:new Date().toISOString() }) as Pick<ApiKey, `id`>

  return { id, key }
}

/** The key's account, null for an unknown key; `lastUsedAt` is refreshed at most hourly, to spare writes */
export function findApiKeyAccountId( key:string ) {
  const apiKey = findApiKeyQuery.get( hashKey( key ) ) as Pick<ApiKey, `id` | `accountId` | `lastUsedAt`> | null
  if (!apiKey) return null

  const now = new Date()
  const lastUsedAt = apiKey.lastUsedAt ? new Date( apiKey.lastUsedAt ).getTime() : 0
  if (now.getTime() - lastUsedAt > LAST_USE_PRECISION_MS) updateLastUsedAtQuery.run({ $id:apiKey.id, $now:now.toISOString() })

  return apiKey.accountId
}

export function getApiKeys() {
  return getApiKeysQuery.all() as ApiKey[]
}

export function deleteApiKey( id:number ) {
  return !!deleteApiKeyQuery.get( id )
}

function hashKey( key:string ) {
  return crypto.createHash( `sha256` ).update( key ).digest( `hex` )
}
