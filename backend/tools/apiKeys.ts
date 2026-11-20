/// <reference types="bun" />

/*
  Manages API keys, the credentials of service accounts (`bot`, `minecraft`, `tools`) and of other external systems. Run from
  backend/, next to the database (`data/db.sqlite`), e.g. inside the backend's container:
    bun tools/apiKeys.ts create <serviceAccount> <label>   prints the new key, once: only its hash is stored
    bun tools/apiKeys.ts list
    bun tools/apiKeys.ts revoke <keyId>
  Rotating a leaked key: create a new one, put it in the client, then revoke the old one
*/

import { createApiKey, deleteApiKey, getApiKeys } from "@fet/auth/apiKeys"
import { Account } from "@fet/auth/account"

const [ command, ...args ] = Bun.argv.slice( 2 )

if (command === `create`) {
  const [ serviceName, label ] = args
  if (!serviceName || !label) throw new Error( `Usage: bun tools/apiKeys.ts create <serviceAccount> <label>` )

  const account = Account.getService( serviceName )
  if (!account) throw new Error( `There is no service account ${serviceName} (they are created when the backend starts)` )

  const { id, key } = createApiKey( account.id, label )
  console.log( `Key #${id} of ${serviceName} (${label}), shown only now:\n${key}` )
} else if (command === `list`) {
  for (const apiKey of getApiKeys()) {
    console.log( `#${apiKey.id}  ${Account.get( apiKey.accountId )?.name}  ${apiKey.label}  created ${apiKey.createdAt}  last used ${apiKey.lastUsedAt ?? `never`}` )
  }
} else if (command === `revoke`) {
  const id = Number( args[ 0 ] )
  if (!Number.isSafeInteger( id )) throw new Error( `Usage: bun tools/apiKeys.ts revoke <keyId>` )

  console.log( deleteApiKey( id ) ? `Revoked key #${id}` : `There is no key #${id}` )
} else {
  throw new Error( `Usage: bun tools/apiKeys.ts create <serviceAccount> <label> | list | revoke <keyId>` )
}
