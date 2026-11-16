import { promises as fs } from "node:fs"
import { compressImage, createImageFileName } from "@lib/images"
import logInfo, { logColorInfo } from "@fet/loggers/logInfo"
import loadDiscordUser, { type DiscordUser } from "@fet/discord/loadDiscordUser"
import getDiscordAvatarUri from "@fet/discord/getDiscordAvatarUri"
import db from "@/db"

export type UserIntegrations = {
  /** `avatarHash`: the Discord avatar the stored copy was made from */
  discord?: { id: string, avatarHash: null | string }
}

type DiscordProfile = { id: string, name: string, avatarHash: null | string }

type SerializedUser = {
  id: number
  createdAt: string
  name: string
  avatarFile: null | string
  integrationsJson: string
}

const AVATARS_PATH = `./uploads/avatars`

db.run( `
  CREATE TABLE IF NOT EXISTS users (
    id               INTEGER PRIMARY KEY,
    createdAt        TEXT NOT NULL,
    name             TEXT NOT NULL,
    avatarFile       TEXT,
    integrationsJson TEXT NOT NULL DEFAULT '{}'
  )
` )
db.run( `CREATE UNIQUE INDEX IF NOT EXISTS usersDiscordId ON users ( json_extract( integrationsJson, '$.discord.id' ) )` )

export class User {
  static readonly #selectQuery = db.prepare( `SELECT * FROM users WHERE id = ?` )
  static readonly #selectByDiscordIdQuery = db.prepare( `SELECT * FROM users WHERE json_extract( integrationsJson, '$.discord.id' ) = ?` )
  static readonly #insertQuery = db.prepare( `INSERT INTO users (createdAt, name, integrationsJson) VALUES ($createdAt, $name, $integrationsJson) RETURNING *` )
  static readonly #updateQuery = db.prepare( `UPDATE users SET name = $name, avatarFile = $avatarFile, integrationsJson = $integrationsJson WHERE id = $id` )

  constructor(
    public id:number,
    public createdAt:Date,
    public name:string,
    /** In `AVATARS_PATH` */
    public avatarFile:null | string,
    public integrations:UserIntegrations,
  ) {}

  get publicData() {
    return { id:this.id, name:this.name, avatarUri:createAvatarUri( this.id, this.avatarFile ) }
  }

  static get( id:number ) {
    const serialized = User.#selectQuery.get( id ) as SerializedUser | null
    return serialized && deserializeUser( serialized )
  }

  static getByDiscordId( discordId:string ) {
    const serialized = User.#selectByDiscordIdQuery.get( discordId ) as SerializedUser | null
    return serialized && deserializeUser( serialized )
  }

  /**
   * The user of a Discord account, created when there is none, with their name and avatar brought up to date: on every login,
   * and when a game's author is saved. The avatar is copied only when Discord's has changed; if copying fails, the old one
   * stays and the next sync tries again
   */
  static async syncWithDiscord( discordUser:DiscordUser ) {
    const profile:DiscordProfile = { id:discordUser.id, name:discordUser.global_name || discordUser.username, avatarHash:discordUser.avatar }
    const user = User.getByDiscordId( profile.id ) ?? User.#create( profile )
    const storedAvatarHash = user.integrations.discord?.avatarHash ?? null

    user.name = profile.name

    if (profile.avatarHash !== storedAvatarHash) {
      const isSynced = await user.#replaceAvatar( profile.avatarHash && getDiscordAvatarUri( profile.id, profile.avatarHash, 256 ) )
      if (isSynced) user.integrations.discord = { id:profile.id, avatarHash:profile.avatarHash }
    }

    user.#save()

    return user
  }

  static async syncWithDiscordId( discordId:string ) {
    const discordUser = await loadDiscordUser( discordId ).catch( () => undefined )
    if (discordUser === undefined) return `DISCORD_UNAVAILABLE`
    if (discordUser === null) return `UNKNOWN_DISCORD_USER`

    return User.syncWithDiscord( discordUser )
  }

  static async getAvatar( id:number ) {
    const user = User.get( id )
    if (!user?.avatarFile) return null

    const file = Bun.file( `${AVATARS_PATH}/${user.avatarFile}` )
    if (!await file.exists()) return null

    return file
  }

  static #create( profile:DiscordProfile ) {
    const integrations:UserIntegrations = { discord:{ id:profile.id, avatarHash:null } }
    const serialized = User.#insertQuery.get({ $createdAt:new Date().toISOString(), $name:profile.name, $integrationsJson:JSON.stringify( integrations ) }) as SerializedUser

    logInfo( `Created user `, { value:profile.name, color:logColorInfo }, ` #${serialized.id} from Discord` )

    return deserializeUser( serialized )
  }

  /** Replaces the avatar with the image at `uri`, compressed (null `uri`: no avatar); false when it could not be downloaded */
  async #replaceAvatar( uri:null | string ) {
    const previousFile = this.avatarFile

    if (!uri) this.avatarFile = null
    else {
      const response = await fetch( uri ).catch( () => null )
      const image = !response?.ok ? null : await compressImage( new Uint8Array( await response.arrayBuffer() ) )
      if (!image) return false

      this.avatarFile = createImageFileName( this.id, image )
      if (this.avatarFile === previousFile) return true

      await Bun.write( `${AVATARS_PATH}/${this.avatarFile}`, image.bytes )
    }

    if (previousFile) await fs.rm( `${AVATARS_PATH}/${previousFile}`, { force:true } )

    return true
  }

  #save() {
    User.#updateQuery.run({ $id:this.id, $name:this.name, $avatarFile:this.avatarFile, $integrationsJson:JSON.stringify( this.integrations ) })
  }
}

/** A user's avatar address, changing with every new avatar (so it is cached for good); null without one */
export function createAvatarUri( userId:number, avatarFile:null | string ) {
  return avatarFile && `/api/users/${userId}/avatar?v=${avatarFile}`
}

function deserializeUser( serialized:SerializedUser ) {
  return new User( serialized.id, new Date( serialized.createdAt ), serialized.name, serialized.avatarFile, JSON.parse( serialized.integrationsJson ) )
}
