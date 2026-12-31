import { drizzle } from 'drizzle-orm/pglite'
import { it as base } from 'vitest'
import { phoneWith } from '../rawRows'
import { scopeOn } from '../scopeOn'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const it = base
  .extend('userId', '00000000-0000-4000-8000-000000000001')
  .extend('scope', async ({ userId }) =>
    scopeOn(drizzle(await phoneWith((add) => add('profiles', { id: userId, settings: {} })))),
  )
