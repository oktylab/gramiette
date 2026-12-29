import { gzipSync } from 'node:zlib'
import type { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import type { NormalizedFood } from '@/domain/food'
import { FoodService } from '@/services/foods/FoodService'
import { copyOf, TODAYS_TABLES } from './database'
import { addTo } from './rawRows'
import { scopeOn } from './scopeOn'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A database as the app packs one: for its backup, and for the food tables it comes with. `fill` begins with our
// tables, which are empty.
export async function packed(fill?: (pg: PGlite) => Promise<unknown>): Promise<Blob> {
  const pg = await copyOf(TODAYS_TABLES)
  await fill?.(pg)
  const file = await pg.dumpDataDir('none')
  await pg.close()
  return new Blob([gzipSync(await file.arrayBuffer(), { level: 1 })], { type: 'application/x-gzip' })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the app comes with, with these foods in place of 13,000.
export function shippedWith(...foods: NormalizedFood[]): Promise<Blob> {
  return packed(async (pg) => {
    if (foods.length) await scopeOn(drizzle(pg)).use(FoodService).save(foods)
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The backup of an older version, whose person started from the DRI equations and had two training days: a man born in 1990,
// of 175 cm and 70 kg, who sits.
export function olderBackup(): Promise<Blob> {
  const id = '00000000-0000-4000-8000-000000000001'
  const man = { sex: 'male', birth_year: 1990, height_cm: 175, everyday: 'sitting', training_days: 0 }
  const dayTargets = { enabled: true, source: 'weekdays', weekdays: [2, 6], extraKcal: 300 }
  const settings = { energyModel: { startFrom: 'dri2023' }, dayTargets }
  const oats = { source: 'usda', source_id: '1', name: 'Oats', basis_unit: 'g', search_text: 'oats' }
  return packed(async (pg) => {
    const add = addTo(pg)
    await add('profiles', { id, ...man, settings })
    await add('body_readings', { user_id: id, date: '2026-12-01', kind: 'weight', value: 70 })
    await add('foods', { ...oats, nutrients: {}, license: '', attribution: '' })
  })
}
