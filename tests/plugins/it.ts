// The test function of every test that needs more than values. A test names what it needs, `({ app }) => …`, and only
// that is made for it. A group adds its own with `.extend('name', …)`.
import { drizzle } from 'drizzle-orm/pglite'
import { it as plain } from 'vitest'
import { setDb } from '@/entrypoints/api/database'
import { emptyDatabase } from './database'
import { app, type TestApp } from './app'

/** `app`: the whole engine, on a database that is empty at the start of the test. */
export const it = plain.extend('app', async (): Promise<TestApp> => {
  const pg = await emptyDatabase()
  setDb({ db: drizzle(pg), close: () => pg.close() })
  return app
})
