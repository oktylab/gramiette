import { drizzle } from 'drizzle-orm/pglite'
import { it as base } from 'vitest'
import { Scope, Shared } from '@/core/Scope'
import { setDb } from '@/entrypoints/api/database'
import { migrate } from '@/entrypoints/worker/migrate'
import { MIGRATIONS } from '@/entrypoints/worker/migrations.gen'
import { OlderActivityService } from '@/services/activity/OlderActivityService'
import { app as engine } from '../../plugins/app'
import { copyOf } from '../../plugins/database'
import { OF_1_0_0 } from '../../plugins/olderPhone'

/**
 * `older`: how many steps of today's tables the phone knew, and what was written into them then; `phone`: the same one,
 * updated; `app`: the engine on it
 */
export const it = base
  .extend('older', { scope: 'file' }, { steps: 0, holds: '' })
  .extend('phone', { scope: 'file' }, async ({ older }, { onCleanup }) => {
    const pg = await copyOf(OF_1_0_0)
    onCleanup(() => pg.close())
    const db = drizzle(pg)
    await migrate(db, MIGRATIONS.slice(0, older.steps))
    await pg.exec(older.holds)
    await migrate(db)
    setDb({ db, close: () => pg.close() })
    await new Scope(db, new Shared()).use(OlderActivityService).convert()
    return pg
  })
  // asked for, so that it is there first
  .extend('app', ({ phone: _phone }) => engine)
