import fs from "node:fs/promises"
import { compressImage, createImageFileName } from "@lib/images"
import logInfo, { logColorInfo } from "@fet/loggers/logInfo"
import loadDiscordUser, { type DiscordUser } from "@fet/discord/loadDiscordUser"
import loadDiscordGuildMember from "@fet/discord/loadDiscordGuildMember"
import getDiscordAvatarUri from "@fet/discord/getDiscordAvatarUri"
import db from "@/db"
import config from "@/config"
import { createRoleAssignments } from "./permissions/roleAssignments"
import logAuth from "./logAuth"
import type { RoleSlug } from "./permissions/roles"
import type { Access } from "./permissions/access"

export type LoginProvider = `discord`

type AccountLogin = {
  provider: LoginProvider
  providerAccountId: string
}

type SerializedAccount = {
  id: number
  kind: AccountKind
  name: string
  avatarFile: null | string
  avatarSourceUri: null | string
  createdAt: string
}

/** `person`: logs in through a provider (`accountLogins`); `service`: an external system, acting by its API keys */
export const ACCOUNT_KINDS = [ `person`, `service` ] as const
export type AccountKind = typeof ACCOUNT_KINDS[ number ]

/** Created at startup when missing (`Account.syncServices`), with their role given once, on creation */
const SERVICE_ACCOUNTS = {
  bot: `bot`,
  minecraft: `minecraft`,
  tools: `admin`,
} as const satisfies Record<string, RoleSlug>

const AVATARS_PATH = `./uploads/avatars`

db.run( `
  CREATE TABLE IF NOT EXISTS accounts (
    id              INTEGER PRIMARY KEY,
    kind            TEXT NOT NULL CHECK (kind IN ('${ACCOUNT_KINDS.join( `', '` )}')),
    name            TEXT NOT NULL,
    avatarFile      TEXT,
    avatarSourceUri TEXT,
    createdAt       TEXT NOT NULL
  ) STRICT
` )
db.run( `CREATE UNIQUE INDEX IF NOT EXISTS accountsServiceName ON accounts (name) WHERE kind = 'service'` )
db.run( `
  CREATE TABLE IF NOT EXISTS accountLogins (
    provider          TEXT NOT NULL,
    providerAccountId TEXT NOT NULL,
    accountId         INTEGER NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    createdAt         TEXT NOT NULL,
    PRIMARY KEY (provider, providerAccountId)
  ) STRICT
` )
db.run( `CREATE INDEX IF NOT EXISTS accountLoginsByAccount ON accountLogins (accountId)` )

const accountRoles = createRoleAssignments({ table:`accountRoles`, externalTable:`accountExternalRoles`, holderTable:`accounts` })

export class Account {
  static readonly #selectQuery = db.prepare( `SELECT * FROM accounts WHERE id = ?` )
  static readonly #selectByLoginQuery = db.prepare( `
    SELECT a.* FROM accounts a
    JOIN accountLogins l ON l.accountId = a.id
    WHERE l.provider = $provider AND l.providerAccountId = $providerAccountId
  ` )
  static readonly #selectServiceQuery = db.prepare( `SELECT * FROM accounts WHERE kind = 'service' AND name = ?` )
  static readonly #selectLoginIdQuery = db.prepare( `SELECT providerAccountId FROM accountLogins WHERE accountId = $accountId AND provider = $provider` )
  static readonly #insertQuery = db.prepare( `INSERT INTO accounts (kind, name, createdAt) VALUES ($kind, $name, $createdAt) RETURNING *` )
  static readonly #insertLoginQuery = db.prepare( `
    INSERT INTO accountLogins (provider, providerAccountId, accountId, createdAt)
    VALUES ($provider, $providerAccountId, $accountId, $createdAt)
  ` )
  static readonly #updateQuery = db.prepare( `UPDATE accounts SET name = $name, avatarFile = $avatarFile, avatarSourceUri = $avatarSourceUri WHERE id = $id` )

  static readonly #create = db.transaction( (kind:AccountKind, name:string, role:RoleSlug, login:null | AccountLogin) => {
    const createdAt = new Date().toISOString()
    const serialized = Account.#insertQuery.get({ $kind:kind, $name:name, $createdAt:createdAt }) as SerializedAccount

    const account = deserializeAccount( serialized )

    if (login) Account.#insertLoginQuery.run({ $provider:login.provider, $providerAccountId:login.providerAccountId, $accountId:account.id, $createdAt:createdAt })
    account.access.assignRole( role )

    logInfo( `Created the ${kind} account `, { value:name, color:logColorInfo }, ` #${account.id}` )

    return account
  } )

  readonly access: Access

  constructor(
    public id:number,
    public kind:AccountKind,
    public name:string,
    /** In `AVATARS_PATH` */
    public avatarFile:null | string,
    /** The image `avatarFile` was made from, so an unchanged one isn't downloaded again */
    public avatarSourceUri:null | string,
    public createdAt:Date,
  ) {
    this.access = accountRoles.createAccess( id )
  }

  get publicData() {
    return { id:this.id, name:this.name, avatarUri:createAvatarUri( this.id, this.avatarFile ) }
  }

  getLoginId( provider:LoginProvider ) {
    const login = Account.#selectLoginIdQuery.get({ $accountId:this.id, $provider:provider }) as { providerAccountId: string } | null
    return login?.providerAccountId ?? null
  }

  /**
   * Stores the roles held on the Discord server (`CACTU_DISCORD_GUILD_ID`), which give the Cactu roles mapped to them; called on
   * every login. Without a Discord login, or with Discord unavailable, the stored ones stay
   */
  async syncDiscordRoles() {
    const guildId = config.CACTU_DISCORD_GUILD_ID
    if (!guildId) return

    const discordId = this.getLoginId( `discord` )
    if (!discordId) return

    const member = await loadDiscordGuildMember( guildId, discordId ).catch( error => logAuth( `Kept the stored Discord roles of `, { value:this.name, color:logColorInfo }, `: ${error.message}` ) )
    if (member === undefined) return

    this.access.replaceExternalRoles( `discord`, member?.roles ?? [] )
  }

  /** Replaces the avatar with the image at `uri`, compressed (null `uri`: no avatar); an unchanged image keeps its file */
  async #replaceAvatar( uri:null | string ) {
    if (uri === this.avatarSourceUri) return

    const previousFile = this.avatarFile

    if (!uri) this.avatarFile = null
    else {
      const response = await fetch( uri ).catch( () => null )
      const image = !response?.ok ? null : await compressImage( new Uint8Array( await response.arrayBuffer() ) )
      if (!image) return

      this.avatarFile = createImageFileName( this.id, image )
      if (this.avatarFile !== previousFile) await Bun.write( `${AVATARS_PATH}/${this.avatarFile}`, image.bytes )
    }

    this.avatarSourceUri = uri
    if (previousFile && previousFile !== this.avatarFile) await fs.rm( `${AVATARS_PATH}/${previousFile}`, { force:true } )
  }

  #save() {
    Account.#updateQuery.run({ $id:this.id, $name:this.name, $avatarFile:this.avatarFile, $avatarSourceUri:this.avatarSourceUri })
  }

  static get( id:number ) {
    const serialized = Account.#selectQuery.get( id ) as SerializedAccount | null
    return serialized && deserializeAccount( serialized )
  }

  static getByLogin( provider:LoginProvider, providerAccountId:string ) {
    const serialized = Account.#selectByLoginQuery.get({ $provider:provider, $providerAccountId:providerAccountId }) as SerializedAccount | null
    return serialized && deserializeAccount( serialized )
  }

  /**
   * The person of a Discord account, created (with the `user` role) when there is none, with their name and avatar brought up
   * to date: on every login, and when a game's author is saved. If copying the avatar fails, the old one stays
   */
  static async syncWithDiscord( discordUser:DiscordUser ) {
    const name = discordUser.global_name || discordUser.username
    const account = Account.getByLogin( `discord`, discordUser.id ) ?? Account.#create( `person`, name, `user`, { provider:`discord`, providerAccountId:discordUser.id } )
    const avatarUri = discordUser.avatar && getDiscordAvatarUri( discordUser.id, discordUser.avatar, 256 )

    account.name = name
    await account.#replaceAvatar( avatarUri )
    account.#save()
    Account.#storeListedAdmin( account, discordUser.id )

    return account
  }

  static async syncWithDiscordId( discordId:string ) {
    const discordUser = await loadDiscordUser( discordId ).catch( () => undefined )
    if (discordUser === undefined) return `DISCORD_UNAVAILABLE`
    if (discordUser === null) return `UNKNOWN_DISCORD_USER`

    return Account.syncWithDiscord( discordUser )
  }

  static getService( name:string ) {
    const serialized = Account.#selectServiceQuery.get( name ) as SerializedAccount | null
    return serialized && deserializeAccount( serialized )
  }

  static async getAvatar( id:number ) {
    const account = Account.get( id )
    if (!account?.avatarFile) return null

    const file = Bun.file( `${AVATARS_PATH}/${account.avatarFile}` )
    if (!await file.exists()) return null

    return file
  }

  /** Creates the missing service accounts of `SERVICE_ACCOUNTS` */
  static syncServices() {
    for (const [ name, role ] of Object.entries( SERVICE_ACCOUNTS )) {
      if (!Account.getService( name )) Account.#create( `service`, name, role, null )
    }
  }

  /** Stores `admin` for the accounts of `CACTU_ADMIN_IDS` (new accounts get it on their first login) */
  static syncAdmins() {
    for (const discordId of config.CACTU_ADMIN_IDS ?? []) {
      const account = Account.getByLogin( `discord`, discordId )
      if (account) Account.#storeListedAdmin( account, discordId )
    }
  }

  /** Removing an ID from `CACTU_ADMIN_IDS` doesn't take the stored role back */
  static #storeListedAdmin( account:Account, discordId:string ) {
    if (!config.CACTU_ADMIN_IDS?.includes( discordId )) return
    if (!account.access.assignRole( `admin` )) return

    logInfo( `Gave the admin role to `, { value:account.name, color:logColorInfo }, ` #${account.id}` )
  }
}

/** An account's avatar address, changing with every new avatar (so it is cached for good); null without one */
export function createAvatarUri( accountId:number, avatarFile:null | string ) {
  return avatarFile && `/api/v1/accounts/${accountId}/avatar?v=${avatarFile}`
}

function deserializeAccount( serialized:SerializedAccount ) {
  return new Account( serialized.id, serialized.kind, serialized.name, serialized.avatarFile, serialized.avatarSourceUri, new Date( serialized.createdAt ) )
}
