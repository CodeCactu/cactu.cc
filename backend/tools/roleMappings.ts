/// <reference types="bun" />

/*
  Maps the roles of external systems to Cactu roles: holding a mapped role there gives the Cactu role (synced on every login). Run
  from backend/, next to the database (`data/db.sqlite`), e.g. inside the backend's container:
    bun tools/roleMappings.ts map <provider> <externalRoleId> <roleSlug>
    bun tools/roleMappings.ts unmap <provider> <externalRoleId> <roleSlug>
    bun tools/roleMappings.ts list
  Providers: discord (role ID: Discord's developer mode, then right click on the role, Copy Role ID)
*/

import { getRoleSlugs } from "@fet/auth/permissions/roles"
import { EXTERNAL_ROLE_PROVIDERS, getExternalRoleMappings, mapExternalRole, unmapExternalRole } from "@fet/auth/permissions/externalRoles"
import exitWithError from "./lib/exitWithError"

const USAGE = `Usage: bun tools/roleMappings.ts map|unmap <${EXTERNAL_ROLE_PROVIDERS.join( `|` )}> <externalRoleId> <roleSlug> | list`

const [ command, ...args ] = Bun.argv.slice( 2 )

if (command === `list`) {
  for (const mapping of getExternalRoleMappings()) console.log( `${mapping.provider}  ${mapping.externalRoleId}  →  ${mapping.roleSlug}` )
} else if (command === `map` || command === `unmap`) {
  const provider = EXTERNAL_ROLE_PROVIDERS.find( knownProvider => knownProvider === args[ 0 ] )
  const [ , externalRoleId, roleSlug ] = args
  if (!provider || !externalRoleId || !roleSlug) exitWithError( `Missing or wrong arguments`, USAGE )

  const roleSlugs = getRoleSlugs()
  if (!roleSlugs.includes( roleSlug )) exitWithError( `There is no role ${roleSlug}`, `Roles: ${roleSlugs.join( `, ` )}` )

  if (command === `map`) console.log( mapExternalRole( provider, externalRoleId, roleSlug ) ? `Mapped ${provider} ${externalRoleId} → ${roleSlug}` : `Already mapped` )
  else console.log( unmapExternalRole( provider, externalRoleId, roleSlug ) ? `Unmapped ${provider} ${externalRoleId} → ${roleSlug}` : `There is no such mapping` )
} else {
  exitWithError( command ? `Unknown command ${command}` : `Missing command`, USAGE )
}
