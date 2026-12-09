import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import * as schema from './schema'
import { existsSync, mkdirSync, renameSync } from 'fs'
import { dirname, join } from 'path'

const dbPath = process.env.DATABASE_URL?.replace('file:', '') || './data/grandpa.db'

// Ensure data directory exists
const dbDir = dirname(dbPath)
if (!existsSync(dbDir)) {
  mkdirSync(dbDir, { recursive: true })
}

// One-time migration from the Scrivenry file name. The -wal and -shm files
// move with the database so no recent writes are left behind.
const legacyPath = join(dbDir, 'scrivenry.db')
if (!existsSync(dbPath) && existsSync(legacyPath)) {
  for (const suffix of ['', '-wal', '-shm']) {
    if (existsSync(legacyPath + suffix)) {
      renameSync(legacyPath + suffix, dbPath + suffix)
    }
  }
  console.log(`Moved ${legacyPath} to ${dbPath}`)
}

const sqlite = new Database(dbPath)

// Enable WAL mode for better concurrent access
sqlite.pragma('journal_mode = WAL')

// Checkpoint aggressively: flush WAL to main DB after every 50 pages written.
// Default is 1000 which risks data loss if container restarts before threshold is hit.
// With directory bind mount + this setting, data is doubly protected.
sqlite.pragma('wal_autocheckpoint = 50')

// Wait up to five seconds for a lock instead of failing at once. Backups and
// the startup script touch the same file.
sqlite.pragma('busy_timeout = 5000')

// With WAL, NORMAL is durable across application crashes and much faster than FULL.
sqlite.pragma('synchronous = NORMAL')

// Enable foreign keys
sqlite.pragma('foreign_keys = ON')

export const db = drizzle(sqlite, { schema })

export { schema }
