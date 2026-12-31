import type { FoodTableId } from '@/shared/enums/foodSources'
import { foods, type LoggedFood } from '@/shared/schemas/foods/foods'
import { sources } from '@/shared/schemas/foods/sources'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import { plain } from '../../../plugins/builders/foods'
import { it as base } from '../../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const it = base
  .extend(
    'food',
    () =>
      (source: FoodTableId | 'off', sourceId: string, name = sourceId, energy = 100): NormalizedFood =>
        plain(sourceId, name, energy, { source, sourceUpdatedAt: new Date('2026-01-01') }),
  )
  .extend(
    'usda',
    ({ food }) =>
      (...names: string[]) =>
        names.map((name) => food('usda', name)),
  )
  .extend(
    'update',
    ({ app }) =>
      () =>
        app.ask(sources.bring, {}),
  )
  .extend('stay', ({ app }) => async (): Promise<LoggedFood[]> => {
    const all: LoggedFood[] = []
    for (let page = 1; ; page++) {
      const { items, hasMore } = await app.ask(foods.list, { query: { page: `${page}`, pageSize: '50' } })
      all.push(...items)
      if (!hasMore) return all
    }
  })
  .extend(
    'names',
    ({ stay }) =>
      async () =>
        (await stay()).map(({ name }) => name),
  )
  .extend(
    'idOf',
    ({ stay }) =>
      async (name: string) =>
        (await stay()).find((food) => food.name === name)?.id ?? '',
  )
