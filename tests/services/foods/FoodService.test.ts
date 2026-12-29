import { describe, expect } from 'vitest'
import { foods } from '@/contracts/foods'
import type { NormalizedFood } from '@/domain/food'
import { plain, record } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it'
import { stored } from '../../plugins/person'

/** `semolina`, `kefir`: a food of a table and a product, as their sources deliver them; `now(id)`: a food as it is shown */
const it = base
  .extend('semolina', plain('sr-20466', 'Semolina', 360, { names: { fr: 'Semoule' } }))
  .extend(
    'kefir',
    record({ source: 'off', sourceId: '2000000000008', name: 'Kefir', nutrients: { energy: 52, protein: 3.4 } }),
  )
  .extend(
    'now',
    ({ app }) =>
      async (id = '') =>
        (await app.ask(foods.get, { params: { id } })).food,
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get, the foods of the catalogue', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are shown with all that is known of them, and none of what the app notes for itself', async ({
    semolina,
    now,
  }) => {
    const [id] = await stored(semolina)
    const shown = await now(id)
    expect(shown).toMatchObject({ id, source: 'usda', sourceId: 'sr-20466', name: 'Semolina', createdBy: null })
    expect(shown.names).toEqual({ fr: 'Semoule' })
    expect(shown).not.toHaveProperty('searchText')
    expect(shown).not.toHaveProperty('barcodes')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are not made up for an id that is not there', async ({ app }) => {
    for (const id of [crypto.randomUUID(), '12'])
      expect(await app.refusal(foods.get, { params: { id } })).toBe('not_found')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('save, foods told about a second time', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stay the same food, with the new values', async ({ semolina, now }) => {
    const [first] = await stored(semolina)
    const [second] = await stored({ ...semolina, nutrients: { energy: 358 } })
    expect(second).toBe(first)
    expect((await now(first)).nutrients).toEqual({ energy: 358 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('take the last word of one and the same delivery', async ({ semolina, now }) => {
    const [id, same] = await stored({ ...semolina, name: 'Semolina, coarse' }, { ...semolina, name: 'Semolina, fine' })
    expect(same).toBe(id)
    expect((await now(id)).name).toBe('Semolina, fine')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('do not lose their label to a record without energy', async ({ kefir, now }) => {
    const [id] = await stored(kefir)
    await stored({ ...kefir, name: 'Kefir, mild', nutrients: { sodium: 40 }, qualityFlags: ['no_energy'] })
    const { name, nutrients, qualityFlags } = await now(id)
    expect({ name, nutrients, qualityFlags }).toEqual({
      name: 'Kefir, mild',
      nutrients: { energy: 52, protein: 3.4 },
      qualityFlags: [],
    })

    // one with energy is a label of its own, and nothing of the old one is mixed into it
    await stored({ ...kefir, nutrients: { energy: 61, fat: 3 } })
    expect((await now(id)).nutrients).toEqual({ energy: 61, fat: 3 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gather their names in every language, and are found by the new one', async ({ app, kefir, now }) => {
    const [id] = await stored({ ...kefir, names: { fr: 'Kéfir de lait' } })
    await stored({ ...kefir, names: { sv: 'Filmjölk' } })
    expect((await now(id)).names).toEqual({ fr: 'Kéfir de lait', sv: 'Filmjölk' })
    const { items } = await app.ask(foods.list, { query: { q: 'filmjolk' } })
    expect(items.map((food) => food.id)).toEqual([id])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('save, foods with a zero byte in a text', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lose the zero byte that Postgres does not store in a text', async ({ kefir, now }) => {
    const dirty = { ...kefir, name: 'Ke\0fir', ingredientsText: 'milk, \0cultures', names: { fr: 'Kéfir\0' } }
    const [id] = await stored(dirty)
    expect(await now(id)).toMatchObject({ name: 'Kefir', ingredientsText: 'milk, cultures', names: { fr: 'Kéfir' } })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('categories, the foods of the catalogue', () => {
  /** `some(category, count, source)`: so many foods of a category */
  const it = base.extend(
    'some',
    () =>
      (category: string | null, count: number, source: NormalizedFood['source'] = 'usda'): NormalizedFood[] =>
        Array.from({ length: count }, (_, i) => record({ source, category, name: `${category} no. ${i}` })),
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are counted, the fullest one first', async ({ app, some }) => {
    await stored(...some('nuts', 1), ...some('dairy', 4), ...some('fish', 2))
    const { items } = await app.ask(foods.categories, {})
    expect(items.map(({ name, count }) => `${count} ${name}`)).toEqual(['4 dairy', '2 fish', '1 nuts'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are not when they are in none, are products, or belong to a table that is off', async ({ app, some }) => {
    await stored(...some(null, 1), ...some('dairy', 1, 'off'), ...some('fish', 1, 'sweden'))
    expect(await app.ask(foods.categories, {})).toEqual({ items: [] })
  })
})
