import fetchCactu from "./fetchCactu"

/** The Cactu backend's permissions the frontend checks */
export type CactuPermission =
  | `gamejams.vote`
  | `gamejams.manage`
  | `satellite.scans.read`
  | `satellite.scans.readHidden`
  | `satellite.scans.manage`
  | `satellite.scans.write`

/** Each of the backend's permissions, with the permissions it includes directly */
export type CactuPermissionRules = Record<string, string[]>

/**
 * Mirrors the backend's `isGranted`: a grant is a permission, or a pattern (`*` grants every permission, `satellite.*`
 * every permission under `satellite.`)
 */
export function isCactuPermissionGranted( grants:readonly string[], permission:CactuPermission ) {
  const segments = permission.split( `.` )
  return grants.includes( permission ) || segments.some( (_, index) => grants.includes( [ ...segments.slice( 0, index ), `*` ].join( `.` ) ) )
}

export function loadCactuPermissionRules() {
  return fetchCactu<{ permissions: CactuPermissionRules }>( `/api/v1/auth/permissions`, { credentials:`include` } ).then( r => r.permissions )
}

/** The permissions a permission includes, directly or through others */
export function getIncludedCactuPermissions( rules:CactuPermissionRules, permission:string ) {
  const includedPermissions = [ ...rules[ permission ] ?? [] ]

  for (const included of includedPermissions) {
    for (const nested of rules[ included ] ?? []) {
      if (!includedPermissions.includes( nested )) includedPermissions.push( nested )
    }
  }

  return includedPermissions
}
