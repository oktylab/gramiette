import { describe, expect } from 'vitest'
import { type Food, foods } from '@/shared/schemas/foods/foods'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import { plain, record } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it'
import { stored } from '../../plugins/person'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend(
    'kefir',
    record({ source: 'off', sourceId: '2000000000008', name: 'Kefir', nutrients: { energy: 52, protein: 3.4 } }),
  )
  .extend('semolina', plain('sr-20466', 'Semolina', 360, { names: { fr: 'Semoule' } }))
  .extend('now', ({ app }) => async (id = ''): Promise<Food> => {
    return (await app.ask(foods.get, { params: { id } })).item
  })
  .extend('found', ({ app }) => async (q: string): Promise<string[]> => {
    return (await app.ask(foods.list, { query: { q } })).items.map(({ name }) => name)
  })
  .extend('some', () => (category: string | null, count: number, source: NormalizedFood['source'] = 'usda') => {
    return Array.from({ length: count }, (_, i) => record({ source, category, name: `${category} no. ${i}` }))
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a food of the catalogue', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is shown with all that is known of it, and is the same food when it is told about again', async ({
    app,
    semolina,
    now,
  }) => {
    const [id, same] = await stored({ ...semolina, name: 'Semolina, coarse' }, semolina)
    expect(same, 'one delivery with it twice').toBe(id)
    const shown = await now(id)
    expect(shown).toMatchObject({ id, source: 'usda', sourceId: 'sr-20466', name: 'Semolina', createdBy: null })
    expect(shown.names).toEqual({ fr: 'Semoule' })
    for (const note of ['searchText', 'barcodes'])
      expect.soft(shown, `${note} is a note of the app for itself`).not.toHaveProperty(note)

    expect(await stored({ ...semolina, nutrients: { energy: 358 } })).toEqual([id])
    expect((await now(id)).nutrients).toEqual({ energy: 358 })
    for (const nobody of [crypto.randomUUID(), '12'])
      expect.soft(await app.refusal(foods.get, { params: { id: nobody } }), nobody).toBe('not_found')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps its values when it is told without energy, and gathers its names in every language', async ({
    kefir,
    now,
    found,
  }) => {
    const [id] = await stored({ ...kefir, names: { fr: 'Kéfir de lait' }, brand: 'Alpage', synonyms: ['Sour drink'] })
    for (const q of ['kefir de lait', 'alpage', 'sour drink']) expect.soft(await found(q), q).toEqual(['Kefir'])
    const lost = { nutrients: { sodium: 40 }, qualityFlags: ['no_nutrition_data' as const] }
    await stored({ ...kefir, name: 'Kefir, mild', names: { sv: 'Filmjölk' }, ...lost, basisUnit: 'ml' })
    expect(await now(id)).toMatchObject({
      name: 'Kefir, mild',
      names: { fr: 'Kéfir de lait', sv: 'Filmjölk' },
      nutrients: { energy: 52, protein: 3.4 },
      basisUnit: 'g',
      qualityFlags: [],
    })
    for (const q of ['kefir de lait', 'filmjolk']) expect.soft(await found(q), q).toEqual(['Kefir, mild'])
    await stored({ ...kefir, nutrients: { energy: 61, fat: 3 } })
    expect((await now(id)).nutrients).toEqual({ energy: 61, fat: 3 })

    const dirty = { ...kefir, name: 'Ke\0fir', ingredientsText: 'milk, \0cultures', names: { fr: 'Kéfir\0' } }
    await stored(dirty)
    expect(await now(id), 'Postgres stores no zero byte in a text').toMatchObject({
      name: 'Kefir',
      ingredientsText: 'milk, cultures',
      names: { fr: 'Kéfir' },
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('of the USDA has the measured values, whichever came first', async ({ now }) => {
    const told = (set: string, name: string, nutrients: NormalizedFood['nutrients']): NormalizedFood =>
      record({ sourceId: 'hummus', name, attribution: `USDA ${set}`, nutrients })
    const [id] = await stored(told('SR Legacy', 'Hummus, old', { energy: 400 }))
    await stored(told('Foundation', 'Hummus, new', { fat: 9 }))
    expect(await now(id), 'also when the measured set has no energy').toMatchObject({
      name: 'Hummus, new',
      nutrients: { fat: 9 },
    })
    await stored(told('Foundation', 'Hummus, new', { energy: 300 }))
    await expect(stored(told('SR Legacy', 'Hummus, old', { energy: 400 }))).rejects.toThrow('hummus was not stored')
    expect(await now(id)).toMatchObject({ name: 'Hummus, new', nutrients: { energy: 300 } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has no carbohydrate when it is plain meat, which the USDA does not say', async ({ now }) => {
    const thigh = { category: 'meat', nutrients: { energy: 120, protein: 19 } }
    const [meat, ...others] = await stored(
      record({ name: 'Chicken, thigh, raw', ...thigh }),
      record({ name: 'Sausage', ...thigh, category: 'coldcuts' }),
      record({ name: 'Unknown meat', category: 'meat', nutrients: { energy: 120 } }),
      record({ name: 'Meat of a shop', ...thigh, source: 'off' }),
    )
    const { nutrients, nutrientFlags } = await now(meat)
    expect(nutrients).toEqual({ energy: 120, protein: 19, carbohydrate: 0 })
    expect(nutrientFlags, 'marked as worked out').toEqual({ carbohydrate: 'derived' })
    for (const id of others) {
      const other = await now(id)
      expect.soft(other.nutrients, other.name).not.toHaveProperty('carbohydrate')
    }
    const [stated] = await stored(
      record({ name: 'Liver', category: 'meat', nutrients: { protein: 20, carbohydrate: 3 } }),
    )
    expect((await now(stated)).nutrients.carbohydrate).toBe(3)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is counted in its category, the fullest first, unless it is a product or its table is off', async ({
    app,
    some,
  }) => {
    await stored(...some(null, 1), ...some('dairy', 1, 'off'), ...some('fish', 1, 'sweden'))
    expect(await app.ask(foods.categories, {})).toEqual({ items: [] })
    await stored(...some('nuts', 1), ...some('dairy', 4), ...some('fish', 2))
    const { items } = await app.ask(foods.categories, {})
    expect(items.map(({ name, count }) => `${count} ${name}`)).toEqual(['4 dairy', '2 fish', '1 nuts'])
  })
})
