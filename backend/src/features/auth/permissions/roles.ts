import db from "@/db"
import logAuth from "../logAuth"
import { getRegisteredPermissions, isGranted, isRegisteredPermission, type PermissionGrant } from "."

/**
 * The roles the backend relies on, created when missing. A role gets its grants here when it is created, or a granted
 * permission when it is registered for the first time; later changes to its grants are kept. A new person gets `user`
 */
const DEFAULT_ROLES = {
  admin: [ `*` ],
  /** Every person, once logged in */
  user: [ `satellite.scans.read` ],
  /**
   * A member of the Cactu community, given by a Discord role mapped to it (`bun tools/roleMappings.ts map discord <roleId> communityMember`).
   * Grant here what only community members may do; logging in isn't enough for it
   */
  communityMember: [ `gamejams.vote` ],
  bot: [ `auth.loginCodes.create`, `satellite.scans.read` ],
  minecraft: [ `minecraft.events.create`, `satellite.scans.write` ],
} as const satisfies Record<string, readonly PermissionGrant[]>
export type RoleSlug = keyof typeof DEFAULT_ROLES

db.run( `CREATE TABLE IF NOT EXISTS permissions (name TEXT PRIMARY KEY) STRICT` )
db.run( `
  CREATE TABLE IF NOT EXISTS roles (
    id   INTEGER PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE
  ) STRICT
` )
db.run( `
  CREATE TABLE IF NOT EXISTS rolePermissions (
    roleId     INTEGER NOT NULL REFERENCES roles (id) ON DELETE CASCADE,
    permission TEXT NOT NULL,
    PRIMARY KEY (roleId, permission)
  ) STRICT
` )

const getPermissionsQuery = db.prepare( `SELECT name FROM permissions` )
const insertPermissionQuery = db.prepare( `INSERT INTO permissions (name) VALUES (?)` )
const deletePermissionQuery = db.prepare( `DELETE FROM permissions WHERE name = ?` )
const deleteGrantsQuery = db.prepare( `DELETE FROM rolePermissions WHERE permission = ?` )
const insertRoleQuery = db.prepare( `INSERT INTO roles (slug) VALUES (?) ON CONFLICT (slug) DO NOTHING RETURNING id` )
const grantPermissionQuery = db.prepare( `INSERT OR IGNORE INTO rolePermissions (roleId, permission) SELECT id, $permission FROM roles WHERE slug = $slug` )
const selectRoleSlugsQuery = db.prepare( `SELECT slug FROM roles ORDER BY slug` )

const storePermissions = db.transaction( (registeredPermissions:string[]) => {
  const storedPermissions = (getPermissionsQuery.all() as { name: string }[]).map( row => row.name )
  const newPermissions = registeredPermissions.filter( permission => !storedPermissions.includes( permission ) )
  const removedPermissions = storedPermissions.filter( permission => !isRegisteredPermission( permission ) )

  for (const permission of newPermissions) insertPermissionQuery.run( permission )
  for (const permission of removedPermissions) {
    deletePermissionQuery.run( permission )
    deleteGrantsQuery.run( permission )
  }

  for (const [ slug, defaults ] of Object.entries( DEFAULT_ROLES )) {
    const isNewRole = !!insertRoleQuery.get( slug )
    const grants = isNewRole ? defaults : defaults.filter( grant => newPermissions.includes( grant ) )

    for (const grant of grants) grantPermissionQuery.run({ $slug:slug, $permission:grant })
  }

  if (newPermissions.length) logAuth( `New permissions: ${newPermissions.join( `, ` )}` )
  if (removedPermissions.length) logAuth( `Removed permissions, with their exact grants: ${removedPermissions.join( `, ` )}` )
} )

/**
 * Stores the registered permissions (a permission no longer registered is deleted with its exact grants) and creates the default
 * roles. Call it once every feature is imported
 */
export function syncPermissions() {
  const registeredPermissions = getRegisteredPermissions()
  const defaultGrants = Object.values( DEFAULT_ROLES ).flat()
  const unknownGrants = defaultGrants.filter( grant => !registeredPermissions.some( permission => isGranted( new Set([ grant ]), permission ) ) )
  if (unknownGrants.length) throw new Error( `Default role grants match no registered permission (are their features imported?): ${unknownGrants.join( `, ` )}` )

  storePermissions( registeredPermissions )
}

export function getRoleSlugs() {
  return (selectRoleSlugsQuery.all() as { slug: string }[]).map( row => row.slug )
}
