import { describe, expect, it } from 'vitest'
import { type Food, foods } from '@/contracts/foods'
import type { NormalizedFood } from '@/domain/food'
import { plain, record } from '../../builders/foods'
import { openApp } from '../../support/openApp'
import { stored } from '../../support/person'

const SEMOLINA = plain('sr-20466', 'Semolina', 360, { names: { fr: 'Semoule' } })
const KEFIR = record({
  source: 'off',
  sourceId: '2000000000008',
  name: 'Kefir',
  nutrients: { energy: 52, protein: 3.4 },
})

describe('the foods of the catalogue', () => {
  const app = openApp()

  const now = async (id = ''): Promise<Food> => (await app.ask(foods.get, { params: { id } })).food

  it('are shown with all that is known of them, and none of what the app notes for itself', async () => {
    const [id] = await stored(SEMOLINA)
    const semolina = await now(id)
    expect(semolina).toMatchObject({ id, source: 'usda', sourceId: 'sr-20466', name: 'Semolina', createdBy: null })
    expect(semolina.names).toEqual({ fr: 'Semoule' })
    expect(semolina).not.toHaveProperty('searchText')
    expect(semolina).not.toHaveProperty('importRunId')
  })

  it('are not made up for an id that is not there', async () => {
    for (const id of [crypto.randomUUID(), '12'])
      expect(await app.refusal(foods.get, { params: { id } })).toBe('not_found')
  })

  describe('told about a second time', () => {
    it('stay the same food, with the new values', async () => {
      const [first] = await stored(SEMOLINA)
      const [second] = await stored({ ...SEMOLINA, nutrients: { energy: 358 } })
      expect(second).toBe(first)
      expect((await now(first)).nutrients).toEqual({ energy: 358 })
    })

    it('take the last word of one and the same delivery', async () => {
      const [id, same] = await stored(
        { ...SEMOLINA, name: 'Semolina, coarse' },
        { ...SEMOLINA, name: 'Semolina, fine' },
      )
      expect(same).toBe(id)
      expect((await now(id)).name).toBe('Semolina, fine')
    })

    it('do not lose their label to a record without energy', async () => {
      const [id] = await stored(KEFIR)
      const gutted = { ...KEFIR, name: 'Kefir, mild', nutrients: { sodium: 40 }, qualityFlags: ['no_energy'] }
      await stored(gutted)
      const { name, nutrients, qualityFlags } = await now(id)
      expect({ name, nutrients, qualityFlags }).toEqual({
        name: 'Kefir, mild',
        nutrients: KEFIR.nutrients,
        qualityFlags: [],
      })

      // one with energy is a label of its own, and nothing of the old one is mixed into it
      await stored({ ...KEFIR, nutrients: { energy: 61, fat: 3 } })
      expect((await now(id)).nutrients).toEqual({ energy: 61, fat: 3 })
    })

    it('gather their names in every language, and are found by the new one', async () => {
      const [id] = await stored({ ...KEFIR, names: { fr: 'Kéfir de lait' } })
      await stored({ ...KEFIR, names: { sv: 'Filmjölk' } })
      expect((await now(id)).names).toEqual({ fr: 'Kéfir de lait', sv: 'Filmjölk' })
      const { items } = await app.ask(foods.list, { query: { q: 'filmjolk' } })
      expect(items.map((food) => food.id)).toEqual([id])
    })
  })

  it('lose the zero byte that Postgres does not store in a text', async () => {
    const dirty = { ...KEFIR, name: 'Ke\0fir', ingredientsText: 'milk, \0cultures', names: { fr: 'Kéfir\0' } }
    const [id] = await stored(dirty)
    expect(await now(id)).toMatchObject({ name: 'Kefir', ingredientsText: 'milk, cultures', names: { fr: 'Kéfir' } })
  })

  describe('by category', () => {
    const some = (
      category: string | null,
      count: number,
      source: NormalizedFood['source'] = 'usda',
    ): NormalizedFood[] =>
      Array.from({ length: count }, (_, i) => record({ source, category, name: `${category} no. ${i}` }))

    it('are counted, the fullest one first', async () => {
      await stored(...some('nuts', 1), ...some('dairy', 4), ...some('fish', 2))
      const { items } = await app.ask(foods.categories, {})
      expect(items.map(({ name, count }) => `${count} ${name}`)).toEqual(['4 dairy', '2 fish', '1 nuts'])
    })

    it('are not when they are in none, are products, or belong to a table that is off', async () => {
      await stored(...some(null, 1), ...some('dairy', 1, 'off'), ...some('fish', 1, 'sweden'))
      expect(await app.ask(foods.categories, {})).toEqual({ items: [] })
    })
  })
})
