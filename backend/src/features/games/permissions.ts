import { registerPermissions, type PermissionRegistryEntries } from "@fet/auth/permissions"

const permissions = registerPermissions({
  "gamejams.vote": [],
  "gamejams.manage": [ `gamejams.vote` ],
})

declare module "@fet/auth/permissions" {
  interface PermissionRegistry extends PermissionRegistryEntries<typeof permissions> {}
}
