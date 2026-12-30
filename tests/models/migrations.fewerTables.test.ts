import { describe, expect, it as base } from 'vitest'
import { PHONE_1_0_0, updatedPhone } from '../plugins/olderPhone'

/**
 * `phone`: the updated one, made once, with what a phone may have besides: a second number of a pack, portions of its own
 * for the `bread`, answered check-ins, food tables. `read(sql)`: rows of it. `rowsOf(table)`: those it had before
 */
const it = base
  .extend('bread', { scope: 'file' }, PHONE_1_0_0.made.bread)
  .extend('phone', { scope: 'file' }, async ({ bread }, { onCleanup }) => {
    const told = `null::uuid, 2, 2150, 100, 70.25, 0.4, null::real, 'onTrack', '{"loggedDays": 9}'::jsonb,
      '{"energy": 2000}'::jsonb, '{"energy": 1950}'::jsonb`
    const phone = await updatedPhone(`
      insert into food_barcodes (food_id, barcode) values ('${bread}', '04006381333931');
      insert into user_servings (id, user_id, food_id, label, quantity, unit, created_at)
        select '11111111-1111-4111-8111-111111111111'::uuid, id, '${bread}'::uuid, 'my slice', 42.5, 'g', '2026-12-02'::timestamptz from profiles
        union all
        select '22222222-2222-4222-8222-222222222222'::uuid, id, '${bread}'::uuid, 'end piece', 20, 'g', '2026-12-01'::timestamptz from profiles;
      insert into user_servings (user_id, food_id, label, quantity, unit)
        select user_id, food_id, 'my bowl', 240, 'ml' from favourite_foods;
      insert into check_ins (user_id, date, goal_id, model_version, expenditure, expenditure_sd, tissue_kg, water_kg,
        kg_per_week, verdict, basis, previous, proposed, status, applied)
        select id, '2026-12-01'::date, ${told}, 'accepted', '{"energy": 1950}'::jsonb from profiles union all
        select id, '2026-12-08'::date, ${told}, 'skipped', null from profiles;
      insert into import_runs (source, source_version, status) values
        ('usda', 'old', 'done'), ('usda', 'new', 'done'), ('swiss', 'old', 'done'), ('swiss', 'old', 'running');`)
    onCleanup(() => phone.close())
    return phone
  })
  .extend('read', ({ phone }) => async (sql: string) => {
    const { rows } = await phone.query(sql)
    return rows
  })
  .extend('rowsOf', () => (table: string) => PHONE_1_0_0.tables[table] ?? [])

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the tables that became part of others', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leave no row behind', async ({ read, rowsOf }) => {
    const [counted] = await read(`select
      (select count(*)::int from recipes) as recipes,
      (select sum(jsonb_array_length(ingredients))::int from recipes where not split) as ingredients,
      (select count(*)::int from body_readings) as readings,
      (select jsonb_array_length(recent_searches) from profiles) as searches,
      (select count(*)::int from diary_entries) as entries`)
    expect(counted).toEqual({
      recipes: rowsOf('recipes').length + rowsOf('saved_meals').length,
      ingredients: rowsOf('recipe_ingredients').length,
      readings: rowsOf('body_weights').length + rowsOf('body_measurements').length,
      searches: rowsOf('recent_searches').length,
      entries: rowsOf('diary_entries').length,
    })
    // the activities of before 2.0 have one of their own
    expect(await read(`select tablename from pg_tables where schemaname = 'public'`)).toHaveLength(13)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keep the order, the amounts and the copies of a recipe', async ({ read }) => {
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

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('make a saved meal a recipe that is logged food by food, and its entries know it', async ({ read, rowsOf }) => {
    const meal = rowsOf('saved_meals').find(({ name }) => name === 'Lunch out')
    expect(
      await read(`select id, servings, split, jsonb_array_length(ingredients) as foods from recipes
      where name = 'Lunch out'`),
    ).toEqual([{ id: meal?.id, servings: 1, split: true, foods: 3 }])
    expect(await read(`select count(*)::int as n from diary_entries where part_of = '${String(meal?.id)}'`)).toEqual([
      { n: 6 },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keep who said a weight, and the newest search first', async ({ read }) => {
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

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keep every number of a pack, the stars and the portions of a food together', async ({ read, rowsOf, bread }) => {
    expect(await read(`select barcodes from foods where id = '${bread}'`)).toEqual([
      { barcodes: ['04006381333931', '4006381333931'] },
    ])
    expect(await read(`select starred_at, servings from kept_foods where food_id = '${bread}'`)).toEqual([
      {
        starred_at: null,
        servings: [
          { id: '22222222-2222-4222-8222-222222222222', label: 'end piece', quantity: 20, unit: 'g' },
          { id: '11111111-1111-4111-8111-111111111111', label: 'my slice', quantity: 42.5, unit: 'g' },
        ],
      },
    ])
    const [star] = rowsOf('favourite_foods')
    const starred = `select food_id, servings -> 0 ->> 'label' as own from kept_foods where starred_at is not null`
    expect(await read(starred)).toEqual([{ food_id: star?.food_id, own: 'my bowl' }])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // One on the day of the targets of 1 December, which it had not changed, and one on a day without any.
  it('put a check-in beside the targets of its day', async ({ read }) => {
    const record = {
      modelVersion: 2,
      expenditure: 2150,
      expenditureSd: 100,
      tissueKg: 70.25,
      waterKg: 0.4,
      kgPerWeek: null,
      verdict: 'onTrack',
      basis: { loggedDays: 9 },
      previous: { energy: 2000 },
      proposed: { energy: 1950 },
    }
    expect(await read(`select date::text, targets, source, check_in from plan_days order by date`)).toEqual([
      {
        date: '2026-12-01',
        targets: { energy: 2000, protein: 120 },
        source: 'manual',
        check_in: { ...record, status: 'accepted', applied: { energy: 1950 } },
      },
      { date: '2026-12-08', targets: null, source: null, check_in: { ...record, status: 'skipped', applied: null } },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('know which version of a food table is there, and that one was being filled', async ({ read }) => {
    expect(await read('select id, version from food_tables order by id')).toEqual([
      { id: 'swiss', version: null },
      { id: 'usda', version: 'new' },
    ])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a phone with rows nobody expects', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a phone with a meal of nothing, a food that is gone and a measure nobody knows opens too', async () => {
    const phone = await updatedPhone(`
    update saved_meals set items = '[]' where name = 'Mornings';
    update recipe_ingredients set food_id = null;
    update body_measurements set kind = 'calf' where kind = 'waist';
    delete from recent_searches;`)
    const { rows: meals } = await phone.query(`select ingredients from recipes where name = 'Mornings'`)
    expect(meals).toEqual([{ ingredients: [] }])
    const { rows: measures } = await phone.query('select kind from body_readings where value = 74')
    expect(measures).toEqual([{ kind: 'calf' }])
    const { rows: people } = await phone.query('select recent_searches from profiles')
    expect(people).toEqual([{ recent_searches: [] }])
    await phone.close()
  })
})
