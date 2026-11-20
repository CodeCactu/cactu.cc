import { Database } from "bun:sqlite"

const db = new Database( `data/db.sqlite`, { create:true } )

db.run( `PRAGMA foreign_keys = ON` )
db.run( `PRAGMA journal_mode = WAL` )
db.run( `PRAGMA synchronous = NORMAL` )
db.run( `PRAGMA busy_timeout = 5000` )

export default db
