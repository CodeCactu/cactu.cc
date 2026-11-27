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
import exitWithError from "./lib/exitWithError"

const [ command, ...args ] = Bun.argv.slice( 2 )

if (command === `create`) {
  const [ serviceName, label ] = args
  if (!serviceName || !label) exitWithError( `Missing arguments`, `Usage: bun tools/apiKeys.ts create <serviceAccount> <label>` )

  const account = Account.getService( serviceName )
  if (!account) exitWithError( `There is no service account ${serviceName}`, `Service accounts are created when the backend starts` )

  const { id, key } = createApiKey( account.id, label )
  console.log( `Key #${id} of ${serviceName} (${label}), shown only now:\n${key}` )
} else if (command === `list`) {
  for (const apiKey of getApiKeys()) {
    console.log( `#${apiKey.id}  ${Account.get( apiKey.accountId )?.name}  ${apiKey.label}  created ${apiKey.createdAt}  last used ${apiKey.lastUsedAt ?? `never`}` )
  }
} else if (command === `revoke`) {
  const id = Number( args[ 0 ] )
  if (!Number.isSafeInteger( id )) exitWithError( `The key ID must be a number`, `Usage: bun tools/apiKeys.ts revoke <keyId>` )

  console.log( deleteApiKey( id ) ? `Revoked key #${id}` : `There is no key #${id}` )
} else {
  exitWithError( command ? `Unknown command ${command}` : `Missing command`, `Usage: bun tools/apiKeys.ts create <serviceAccount> <label> | list | revoke <keyId>` )
}
