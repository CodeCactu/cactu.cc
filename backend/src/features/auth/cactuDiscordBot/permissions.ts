import { registerPermissions, type PermissionRegistryEntries } from "@fet/auth/permissions"

const permissions = registerPermissions({
  "auth.loginCodes.create": [],
})

declare module "@fet/auth/permissions" {
  interface PermissionRegistry extends PermissionRegistryEntries<typeof permissions> {}
}
