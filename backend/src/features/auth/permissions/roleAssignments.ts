import db from "@/db"
import { Access, type RoleAssignments } from "./access"
import "./roles" // Its table references roles, which must be created first.

/** Lets the rows of `holderTable` hold roles, kept in `table`; a row goes with its holder or role */
export function createRoleAssignments( table:string, holderTable:string ) {
  db.run( `
    CREATE TABLE IF NOT EXISTS ${table} (
      holderId INTEGER NOT NULL REFERENCES ${holderTable} (id) ON DELETE CASCADE,
      roleId   INTEGER NOT NULL REFERENCES roles (id) ON DELETE CASCADE,
      PRIMARY KEY (holderId, roleId)
    ) STRICT
  ` )

  const assignQuery = db.prepare( `INSERT OR IGNORE INTO ${table} (holderId, roleId) SELECT $holderId, id FROM roles WHERE slug = $slug` )
  const selectRoleSlugsQuery = db.prepare( `SELECT r.slug FROM ${table} assignment JOIN roles r ON r.id = assignment.roleId WHERE assignment.holderId = ?` )

  const roleAssignments:RoleAssignments = {
    assign: (holderId, roleSlug) => assignQuery.run({ $holderId:holderId, $slug:roleSlug }).changes > 0,
    getRoleSlugs: holderId => (selectRoleSlugsQuery.all( holderId ) as { slug: string }[]).map( row => row.slug ),
  }

  return {
    /** Runs no query: the access loads its permissions on the first check */
    createAccess( holderId:number ) {
      return new Access( holderId, roleAssignments )
    },
  }
}
