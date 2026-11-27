import db from "@/db"
import { Access, type RoleAssignments } from "./access"
import "./externalRoles" // Its query joins the roles and their external mappings, which must be created first.

type RoleAssignmentTables = {
  /** The roles given in Cactu */
  table: string
  /** The roles the holders have in external systems, as those report them; they give the Cactu roles mapped in `externalRoleMappings` */
  externalTable: string
  /** The table of the rows that hold the roles (`accounts`); deleting a row deletes its roles */
  holderTable: string
}

/** Lets the rows of `holderTable` hold roles: given in Cactu, or mapped from their roles in external systems; a row goes with its holder */
export function createRoleAssignments({ table, externalTable, holderTable }:RoleAssignmentTables) {
  db.run( `
    CREATE TABLE IF NOT EXISTS ${table} (
      holderId INTEGER NOT NULL REFERENCES ${holderTable} (id) ON DELETE CASCADE,
      roleId   INTEGER NOT NULL REFERENCES roles (id) ON DELETE CASCADE,
      PRIMARY KEY (holderId, roleId)
    ) STRICT
  ` )
  db.run( `
    CREATE TABLE IF NOT EXISTS ${externalTable} (
      holderId       INTEGER NOT NULL REFERENCES ${holderTable} (id) ON DELETE CASCADE,
      provider       TEXT NOT NULL,
      externalRoleId TEXT NOT NULL,
      PRIMARY KEY (holderId, provider, externalRoleId)
    ) STRICT
  ` )

  const assignQuery = db.prepare( `INSERT OR IGNORE INTO ${table} (holderId, roleId) SELECT $holderId, id FROM roles WHERE slug = $slug` )
  const selectRoleSlugsQuery = db.prepare( `
    SELECT r.slug
    FROM ${table} assignment
    JOIN roles r ON r.id = assignment.roleId
    WHERE assignment.holderId = $holderId

    UNION

    SELECT r.slug
    FROM ${externalTable} membership
    JOIN externalRoleMappings mapping ON mapping.provider = membership.provider AND mapping.externalRoleId = membership.externalRoleId
    JOIN roles r ON r.id = mapping.roleId
    WHERE membership.holderId = $holderId
  ` )
  const deleteExternalRolesQuery = db.prepare( `DELETE FROM ${externalTable} WHERE holderId = $holderId AND provider = $provider` )
  const insertExternalRoleQuery = db.prepare( `INSERT OR IGNORE INTO ${externalTable} (holderId, provider, externalRoleId) VALUES ($holderId, $provider, $externalRoleId)` )

  const roleAssignments:RoleAssignments = {
    assign: (holderId, roleSlug) => assignQuery.run({ $holderId:holderId, $slug:roleSlug }).changes > 0,
    getRoleSlugs: holderId => (selectRoleSlugsQuery.all({ $holderId:holderId }) as { slug: string }[]).map( row => row.slug ),
    replaceExternal: db.transaction( (holderId, provider, externalRoleIds) => {
      deleteExternalRolesQuery.run({ $holderId:holderId, $provider:provider })
      for (const externalRoleId of externalRoleIds) insertExternalRoleQuery.run({ $holderId:holderId, $provider:provider, $externalRoleId:externalRoleId })
    } ),
  }

  return {
    /** Runs no query: the access loads its permissions on the first check */
    createAccess( holderId:number ) {
      return new Access( holderId, roleAssignments )
    },
  }
}
