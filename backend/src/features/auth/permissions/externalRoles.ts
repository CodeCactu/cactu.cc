import db from "@/db"
import "./roles" // Its table references roles, which must be created first.

/** The external systems whose roles give Cactu roles */
export const EXTERNAL_ROLE_PROVIDERS = [ `discord` ] as const
export type ExternalRoleProvider = typeof EXTERNAL_ROLE_PROVIDERS[ number ]

export type ExternalRoleMapping = {
  provider: ExternalRoleProvider
  externalRoleId: string
  roleSlug: string
}

db.run( `
  CREATE TABLE IF NOT EXISTS externalRoleMappings (
    provider       TEXT NOT NULL,
    externalRoleId TEXT NOT NULL,
    roleId         INTEGER NOT NULL REFERENCES roles (id) ON DELETE CASCADE,
    PRIMARY KEY (provider, externalRoleId, roleId)
  ) STRICT
` )

const selectMappingsQuery = db.prepare( `
  SELECT m.provider, m.externalRoleId, r.slug AS roleSlug
  FROM externalRoleMappings m
  JOIN roles r ON r.id = m.roleId
  ORDER BY m.provider, m.externalRoleId, r.slug
` )
const insertMappingQuery = db.prepare( `
  INSERT OR IGNORE INTO externalRoleMappings (provider, externalRoleId, roleId)
  SELECT $provider, $externalRoleId, id FROM roles WHERE slug = $roleSlug
` )
const deleteMappingQuery = db.prepare( `
  DELETE FROM externalRoleMappings
  WHERE provider = $provider AND externalRoleId = $externalRoleId AND roleId = (SELECT id FROM roles WHERE slug = $roleSlug)
` )

/** Whether the mapping is new: false when it exists, or for an unknown role slug */
export function mapExternalRole( provider:ExternalRoleProvider, externalRoleId:string, roleSlug:string ) {
  return insertMappingQuery.run({ $provider:provider, $externalRoleId:externalRoleId, $roleSlug:roleSlug }).changes > 0
}

export function unmapExternalRole( provider:ExternalRoleProvider, externalRoleId:string, roleSlug:string ) {
  return deleteMappingQuery.run({ $provider:provider, $externalRoleId:externalRoleId, $roleSlug:roleSlug }).changes > 0
}

export function getExternalRoleMappings() {
  return selectMappingsQuery.all() as ExternalRoleMapping[]
}
