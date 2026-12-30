import { drizzle } from 'drizzle-orm/pglite'
import { it as plain } from 'vitest'
import { setDb } from '@/entrypoints/api/database'
import { answerRequest } from '@/entrypoints/api/router'
import { emptyDatabase } from './database'

/** `answer`: the engine on an empty database, one for the whole file. */
export const onFileEngine = plain.extend('answer', { scope: 'file' }, async ({}, { onCleanup }) => {
  const pg = await emptyDatabase()
  setDb({ db: drizzle(pg), close: () => pg.close() })
  onCleanup(() => setDb(null))
  return answerRequest
})
