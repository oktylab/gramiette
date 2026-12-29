// The test function of every test that needs more than values. A test names what it needs, `({ app }) => …`, and only
// that is made for it. A group adds its own with `.extend('name', …)`.
import { drizzle } from 'drizzle-orm/pglite'
import { it as plain } from 'vitest'
import type { NormalizedFood } from '@/domain/food'
import { setDb } from '@/entrypoints/api/database'
import { app, type TestApp } from './app'
import { emptyDatabase } from './database'
import { stored } from './person'

interface App extends TestApp {
  /** puts a food into the catalogue; answers its id */
  stored: (food: NormalizedFood) => Promise<string>
}

/** `app`: the whole engine, on a database that is empty at the start of the test and gone after it. */
export const it = plain.extend('app', async ({ task: _task }, { onCleanup }): Promise<App> => {
  const pg = await emptyDatabase()
  setDb({ db: drizzle(pg), close: () => pg.close() })
  onCleanup(() => setDb(null))
  return {
    ...app,
    stored: async (food) => {
      const [id = ''] = await stored(food)
      return id
    },
  }
})
