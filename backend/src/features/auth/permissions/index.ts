/** Declaration merging needs an interface: each feature adds its permissions to it in its own `permissions.ts` */
export interface PermissionRegistry {}

export type Permission = keyof PermissionRegistry

type PermissionNamespace<Name extends string> = Name extends `${infer Head}.${infer Rest}` ? Head | `${Head}.${PermissionNamespace<Rest>}` : never

/** A permission, or a pattern: `*` grants every permission, `satellite.*` every permission under `satellite.` */
export type PermissionGrant = Permission | `*` | `${PermissionNamespace<Permission>}.*`

/**
 * Adds the result of `registerPermissions` to `Permission`:
 * `declare module "@fet/auth/permissions" { interface PermissionRegistry extends PermissionRegistryEntries<typeof permissions> {} }`
 */
export type PermissionRegistryEntries<Permissions extends string[]> = Record<Permissions[ number ], true>

/** Each registered permission, with the permissions it includes directly */
const registeredPermissions = new Map<string, readonly string[]>()

/** Registers each key as a permission including the listed ones, which must be registered before it (earlier in the list) */
export function registerPermissions<const Name extends string>( permissions:Record<Name, readonly NoInfer<Name>[]> ) {
  for (const [ permission, includedPermissions ] of Object.entries<readonly string[]>( permissions )) {
    if (permission.includes( `*` )) throw new Error( `The permission ${permission} has a *, which only patterns may have` )
    if (registeredPermissions.has( permission )) throw new Error( `The permission ${permission} is registered twice` )

    const unknownPermission = includedPermissions.find( included => !registeredPermissions.has( included ) )
    if (unknownPermission) throw new Error( `The permission ${permission} includes ${unknownPermission}, which must be registered before it` )

    registeredPermissions.set( permission, includedPermissions )
  }

  return Object.keys( permissions ) as Name[]
}

export function isRegisteredPermission( permission:string ) {
  return registeredPermissions.has( permission )
}

export function getRegisteredPermissions() {
  return [ ...registeredPermissions.keys() ] as Permission[]
}

/** Each registered permission, with the permissions it includes directly */
export function getPermissionRules() {
  return Object.fromEntries( registeredPermissions ) as Record<Permission, readonly Permission[]>
}

export function isGranted( grants:ReadonlySet<string>, permission:string ) {
  const segments = permission.split( `.` )
  return grants.has( permission ) || segments.some( (_, index) => grants.has( [ ...segments.slice( 0, index ), `*` ].join( `.` ) ) )
}

/** The grants, plus every permission that a granted one includes, directly or through others */
export function expandGrants( grants:Iterable<string> ) {
  const expandedGrants = new Set( grants )
  const grantedPermissions = getRegisteredPermissions().filter( permission => isGranted( expandedGrants, permission ) )

  for (const permission of grantedPermissions) {
    for (const included of registeredPermissions.get( permission ) ?? []) {
      if (isGranted( expandedGrants, included )) continue

      expandedGrants.add( included )
      grantedPermissions.push( included as Permission )
    }
  }

  return expandedGrants
}
