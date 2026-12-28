import type { Db } from '@/core/Database'
import { MIGRATIONS } from '@/entrypoints/worker/migrations.gen'

interface Migrator {
  dialect: { migrate: (migrations: unknown, session: unknown, config: object) => Promise<void> }
  session: unknown
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Brings a database up to date with the SQL in the app, with the same notes as Drizzle's own migrator, which reads a
// folder and so cannot run on a phone. An early version came to the same tables by
// eight migrations: the first here has the moment of the last of those, and so is passed by on its phones.
export async function migrate(db: Db, list = MIGRATIONS): Promise<void> {
  const migrations = await Promise.all(
    list.map(async ({ sql, when }) => ({
      sql: sql.split('--> statement-breakpoint'),
      bps: true,
      folderMillis: when,
      hash: await sha256Hex(sql),
    })),
  )
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- both are there, but not in Drizzle's types
  const { dialect, session } = db as unknown as Migrator
  // runs those that are missing in one transaction
  await dialect.migrate(migrations, session, {})
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}
