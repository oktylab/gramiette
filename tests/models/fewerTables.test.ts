import type { PGlite } from '@electric-sql/pglite'
import { afterEach, describe, expect, it } from 'vitest'
import { PHONE_1_0_0, updatedPhone } from '../support/olderPhone'

const { tables } = PHONE_1_0_0
const rowsOf = (table: string): Record<string, unknown>[] => tables[table] ?? []

describe('the tables that became part of others', () => {
  let phone: PGlite
  afterEach(() => phone.close())
  const read = async (sql: string): Promise<unknown[]> => (await phone.query(sql)).rows

  it('leave no row behind', async () => {
    phone = await updatedPhone()
    const [counted] = await read(`select
      (select count(*)::int from recipes) as recipes,
      (select sum(jsonb_array_length(ingredients))::int from recipes where not split) as ingredients,
      (select sum(jsonb_array_length(ingredients))::int from supplements) as lines,
      (select count(*)::int from body_readings) as readings,
      (select jsonb_array_length(recent_searches) from profiles) as searches,
      (select count(*)::int from diary_entries) as entries`)
    expect(counted).toEqual({
      recipes: rowsOf('recipes').length + rowsOf('saved_meals').length,
      ingredients: rowsOf('recipe_ingredients').length,
      lines: rowsOf('supplement_ingredients').length,
      readings: rowsOf('body_weights').length + rowsOf('body_measurements').length,
      searches: rowsOf('recent_searches').length,
      entries: rowsOf('diary_entries').length,
    })
    const names = 'select tablename from pg_tables where schemaname = $1'
    expect((await phone.query(names, ['public'])).rows).toHaveLength(17)
  })

  it('keep the order, the amounts and the copies of a recipe', async () => {
    phone = await updatedPhone()
    const lines =
      await read(`select i ->> 'amount' as amount, i -> 'snapshot' ->> 'name' as name, i ->> 'recipeId' as recipe
      from recipes, jsonb_array_elements(ingredients) i where recipes.name = 'Bowl'`)
    // the jam was deleted, and its line kept the numbers
    expect(lines).toEqual([
      { amount: '200', name: 'Milk', recipe: null },
      { amount: '1', name: 'Granola', recipe: PHONE_1_0_0.made.recipe },
      { amount: '1', name: 'Jam', recipe: null },
    ])
  })

  it('make a saved meal a recipe that is logged food by food, and its entries know it', async () => {
    phone = await updatedPhone()
    const meal = rowsOf('saved_meals').find(({ name }) => name === 'Lunch out')
    expect(
      await read(`select id, servings, split, jsonb_array_length(ingredients) as foods from recipes
      where name = 'Lunch out'`),
    ).toEqual([{ id: meal?.id, servings: 1, split: true, foods: 3 }])
    expect(await read(`select count(*)::int as n from diary_entries where part_of = '${String(meal?.id)}'`)).toEqual([
      { n: 6 },
    ])
  })

  it('keep who said a weight, and the newest search first', async () => {
    phone = await updatedPhone()
    expect(
      await read(`select date::text, kind, value, note, source, source_app from body_readings order by date, kind`),
    ).toEqual([
      { date: '2026-12-01', kind: 'weight', value: 64, note: null, source: 'typed', source_app: null },
      { date: '2026-12-03', kind: 'weight', value: 63.9, note: 'After a run', source: 'typed', source_app: null },
      { date: '2026-12-05', kind: 'bodyFat', value: 24.5, note: null, source: 'health', source_app: 'Scale' },
      { date: '2026-12-05', kind: 'weight', value: 63.8, note: null, source: 'health', source_app: 'Scale' },
      { date: '2026-12-07', kind: 'waist', value: 74, note: null, source: 'typed', source_app: null },
      { date: '2026-12-07', kind: 'weight', value: 63.4, note: null, source: 'typed', source_app: null },
    ])
    expect(await read('select recent_searches from profiles')).toEqual([{ recent_searches: ['oats', 'milk'] }])
  })

  it('open a phone with a meal of nothing, a food that is gone and a measure nobody knows', async () => {
    phone = await updatedPhone(`
      update saved_meals set items = '[]' where name = 'Mornings';
      update recipe_ingredients set food_id = null;
      update body_measurements set kind = 'calf' where kind = 'waist';
      delete from recent_searches;`)
    expect(await read(`select ingredients from recipes where name = 'Mornings'`)).toEqual([{ ingredients: [] }])
    expect(await read(`select kind from body_readings where value = 74`)).toEqual([{ kind: 'calf' }])
    expect(await read('select recent_searches from profiles')).toEqual([{ recent_searches: [] }])
  })
})
