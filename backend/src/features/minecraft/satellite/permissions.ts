import { registerPermissions, type PermissionRegistryEntries } from "@fet/auth/permissions"

const permissions = registerPermissions({
  "satellite.scans.read": [],
  "satellite.scans.readHidden": [ `satellite.scans.read` ],
  "satellite.scans.write": [ `satellite.scans.read` ],
  "satellite.scans.manage": [ `satellite.scans.readHidden`, `satellite.scans.write` ],
})

declare module "@fet/auth/permissions" {
  interface PermissionRegistry extends PermissionRegistryEntries<typeof permissions> {}
}
