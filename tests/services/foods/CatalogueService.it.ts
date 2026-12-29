import type { FoodTableId } from '@/config/foodSources'
import { foods, type LoggedFood } from '@/contracts/foods'
import { sources } from '@/contracts/sources'
import type { NormalizedFood } from '@/domain/food'
import { plain } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it'

/**
 * `food(source, sourceId, name, energy)`: a food as a table or a product has it; `usda(...names)`: foods of that table;
 * `update()`: the app brings its tables; `stay()`: the foods a person can find then, by name; `names()`: their names;
 * `idOf(name)`: the id of one
 */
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
