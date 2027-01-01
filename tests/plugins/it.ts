import { drizzle } from 'drizzle-orm/pglite'
import { it as plain } from 'vitest'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import { openDatabase } from '@/backend/entrypoints/api/http/OpenDatabase'
import { app, type TestApp } from './app'
import { emptyDatabase } from './database'
import { stored } from './person'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface App extends TestApp {
  stored: (food: NormalizedFood) => Promise<string>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const it = plain.extend('app', async ({ task: _task }, { onCleanup }): Promise<App> => {
  const pg = await emptyDatabase()
  openDatabase.set({ db: drizzle(pg), close: () => pg.close() })
  onCleanup(() => openDatabase.set(null))
  return {
    ...app,
    stored: async (food) => {
      const [id = ''] = await stored(food)
      return id
    },
  }
})
