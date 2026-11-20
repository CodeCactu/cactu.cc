import db from "@/db"
import { expandGrants, isGranted, type Permission } from "."
import "./roles" // Its query reads the roles tables, which must be created first.

export type RoleAssignments = {
  /** Whether the role was assigned now: false when already held, or for an unknown role slug */
  assign: (holderId:number, roleSlug:string) => boolean
  getRoleSlugs: (holderId:number) => string[]
}

/** What the holder of some roles may do. Its grants load on first use, and again after a role change */
export class Access {
  static readonly #selectGrantsQuery = db.prepare( `
    SELECT DISTINCT rp.permission
    FROM rolePermissions rp
    JOIN roles r ON r.id = rp.roleId
    WHERE r.slug IN (SELECT value FROM json_each( ? ))
  ` )

  #grants: undefined | ReadonlySet<string>

  constructor(
    readonly holderId:number,
    readonly roleAssignments:RoleAssignments,
  ) {}

  /** The permissions and patterns (`*`, `satellite.*`) the holder's roles grant, plus the permissions they include */
  get grants() {
    if (!this.#grants) {
      const roleSlugs = this.roleAssignments.getRoleSlugs( this.holderId )
      const rows = Access.#selectGrantsQuery.all( JSON.stringify( roleSlugs ) ) as { permission: string }[]

      this.#grants = expandGrants( rows.map( row => row.permission ) )
    }

    return this.#grants
  }

  can( permission:Permission ) {
    return isGranted( this.grants, permission )
  }

  /** Whether the holder didn't have the role yet; an unknown role slug assigns nothing */
  assignRole( roleSlug:string ) {
    const isNewRole = this.roleAssignments.assign( this.holderId, roleSlug )
    if (isNewRole) this.#grants = undefined

    return isNewRole
  }
}
