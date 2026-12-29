import { readFileSync } from 'node:fs'
import type { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { z } from 'zod'
import { setDb } from '@/entrypoints/api/database'
import { migrate } from '@/entrypoints/worker/migrate'
import { MIGRATIONS } from '@/entrypoints/worker/migrations.gen'
import { copyOf, type Template } from './database'
import { addTo } from './rawRows'

const MIGRATIONS_THEN = 4
// each after those it points to
const FILLED_IN_ORDER = [
  'profiles',
  'foods',
  'food_barcodes',
  'favourite_foods',
  'goals',
  'nutrition_targets',
  'days',
  'body_weights',
  'body_measurements',
  'recent_searches',
  'photos',
  'recipes',
  'recipe_ingredients',
  'saved_meals',
  'diary_entries',
  'supplements',
  'supplement_ingredients',
  'user_supplements',
  'supplement_intakes',
]

const Phone = z.object({
  /** ids of what the person made */
  made: z.object({ bread: z.string(), recipe: z.string(), supplement: z.string() }),
  /** the rows of each table, as Postgres writes them */
  tables: z.record(z.string(), z.array(z.record(z.string(), z.unknown()))),
  /** what 1.0.0 answered to the screens */
  answers: z.record(z.string(), z.unknown()),
})

export const PHONE_1_0_0 = Phone.parse(
  JSON.parse(readFileSync(new URL('./stubs/older/phone-1.0.0.json', import.meta.url), 'utf8')),
)

// A phone as version 1.0.0 left it.
export const OF_1_0_0: Template = {
  name: 'phone-1.0.0',
  from: ['tests/plugins/olderPhone.ts', 'tests/plugins/rawRows.ts', 'tests/plugins/stubs/older/phone-1.0.0.json'],
  fill: async (pg) => {
    await migrate(drizzle(pg), MIGRATIONS.slice(0, MIGRATIONS_THEN))
    const add = addTo(pg)
    for (const table of FILLED_IN_ORDER) for (const row of PHONE_1_0_0.tables[table] ?? []) await add(table, row)
  },
}

// The same phone after the update to the app of today. `change` stands for what only some of them have. The test
// closes it.
export async function updatedPhone(change?: string): Promise<PGlite> {
  const pg = await copyOf(OF_1_0_0)
  if (change) await pg.exec(change)
  const db = drizzle(pg)
  await migrate(db)
  setDb({ db, close: () => pg.close() })
  return pg
}
