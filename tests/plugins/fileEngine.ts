import { drizzle } from 'drizzle-orm/pglite'
import { it as plain } from 'vitest'
import { openDatabase } from '@/backend/entrypoints/api/http/OpenDatabase'
import { router } from '@/backend/entrypoints/api/http/Router'
import { emptyDatabase } from './database'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const onFileEngine = plain.extend('answer', { scope: 'file' }, async ({}, { onCleanup }) => {
  const pg = await emptyDatabase()
  openDatabase.set({ db: drizzle(pg), close: () => pg.close() })
  onCleanup(() => openDatabase.set(null))
  return (request: Request) => router.answer(request)
})
