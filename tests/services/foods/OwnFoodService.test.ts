import { describe, expect, it } from 'vitest'
import { diary } from '@/contracts/diary'
import { favourites } from '@/contracts/favourites'
import { foods, type OwnFoodInput } from '@/contracts/foods'
import { draftOf, toInput } from '@/features/food/contribute/foodDraft'
import { openScope } from '@/entrypoints/api/database'
import { FoodRepository } from '@/repositories/foods/FoodRepository'
import { plain, record } from '../../builders/foods'
import { openApp } from '../../support/openApp'
import { eaten, owner, stored } from '../../support/person'

const NOBODY = '00000000-0000-4000-8000-000000000000'
const CODE = '9780201379624'
const SYRUP = plain(CODE, 'Syrup', 270, { source: 'off', barcode: CODE, barcodeAliases: [CODE] })

const typed = (more: Partial<OwnFoodInput> = {}): OwnFoodInput => ({
  name: 'Carrot muffin',
  basisUnit: 'g',
  nutrients: { energy: 320, protein: 6 },
  servings: [],
  ...more,
})

async function scanned(code: string): Promise<string | undefined> {
  const { user } = await owner()
  return (await (await openScope()).use(FoodRepository).byBarcode(user.id, [code]))?.id
}

describe('OwnFoodService', () => {
  const app = openApp()

  async function found(query: Record<string, string>): Promise<string[]> {
    const { items } = await app.ask(foods.list, { query })
    return items.map(({ name }) => name)
  }

  it('has a food at once, by name and by barcode', async () => {
    const { user } = await owner()
    const { food } = await app.ask(foods.save, {
      body: typed({
        name: 'Fromage frais nature',
        brand: 'Alpage',
        barcode: '7610000000004',
        servings: [{ label: '1 cup', quantity: 200, unit: 'g' }],
        packageQuantity: 500,
      }),
    })

    expect(food).toMatchObject({
      source: 'user',
      brand: 'Alpage',
      barcode: '7610000000004',
      nutrients: { energy: 320, protein: 6 },
      servings: [{ id: 's1', label: '1 cup', quantity: 200, unit: 'g' }],
      defaultServingId: 's1',
      packageQuantity: 500,
      packageUnit: 'g',
      license: 'own',
      createdBy: user.id,
      archivedAt: null,
    })
    expect(await app.ask(foods.get, { params: { id: food.id } })).toEqual({ food })
    expect(await scanned('7610000000004')).toBe(food.id)
    expect(await found({ q: 'fromage frais', mine: 'true' })).toEqual(['Fromage frais nature'])
  })

  it('marks an energy the other values cannot add up to', async () => {
    // 6 g of protein are 24 kcal
    const { food } = await app.ask(foods.save, {
      body: typed({ nutrients: { energy: 320, protein: 6, fat: 0, carbohydrate: 0 } }),
    })
    expect(food.qualityFlags).toEqual(['energy_inconsistent'])
  })

  it.each([undefined, null])(
    'keeps the ingredients of a food when it is changed and %s is said of them',
    async (none) => {
      const { food } = await app.ask(foods.save, { body: typed({ ingredientsText: 'flour, carrots' }) })
      const body = typed({ name: 'Glazed carrot muffin', ingredientsText: none })
      const { food: changed } = await app.ask(foods.update, { params: { id: food.id }, body })
      expect(changed).toMatchObject({ name: 'Glazed carrot muffin', ingredientsText: 'flour, carrots' })
    },
  )

  it('leaves the days alone that a food was eaten on, whatever becomes of it', async () => {
    const { id } = (await app.ask(foods.save, { body: typed() })).food
    const { date } = await eaten(id, { amount: 75 })
    const energyOfTheDay = async (): Promise<number | undefined> =>
      (await app.ask(diary.day, { params: { date } })).totals.food.totals.energy
    // three quarters of 320
    expect(await energyOfTheDay()).toBe(240)

    const richer = typed({ name: 'Carrot muffin with nuts', nutrients: { energy: 410, fat: 21 } })
    const { food } = await app.ask(foods.update, { params: { id }, body: richer })
    expect(food).toMatchObject({ id, name: 'Carrot muffin with nuts', nutrients: { energy: 410, fat: 21 } })
    await app.ask(foods.remove, { params: { id } })

    expect(await energyOfTheDay()).toBe(240)
    expect(await found({ q: 'muffin' })).toEqual([])
    expect((await app.ask(foods.get, { params: { id } })).food.archivedAt).toMatch(/^\d{4}-/)
  })

  it('frees the barcode that a change takes away', async () => {
    const { food } = await app.ask(foods.save, { body: typed({ barcode: CODE }) })
    await app.ask(foods.update, { params: { id: food.id }, body: typed() })
    expect(await scanned(CODE)).toBeUndefined()
  })

  it('refuses a barcode another food has, one that is none, and a food without energy', async () => {
    await stored(SYRUP)
    expect(await app.refusal(foods.save, { body: typed({ barcode: CODE }) })).toBe('barcode_exists')
    expect(await app.refusal(foods.save, { body: typed({ barcode: '123' }) })).toBe('invalid_barcode')
    expect(await app.refusal(foods.save, { body: typed({ nutrients: { protein: 1 } }) })).toBe('energy_required')
  })

  it.each([
    ['no name', { name: ' ' }],
    ['a value below nothing', { nutrients: { energy: -1 } }],
    ['eleven servings', { servings: Array.from({ length: 11 }, () => ({ label: 'x', quantity: 1, unit: 'g' })) }],
    ['a unit that is none of a label', { basisUnit: 'serving' }],
  ])('refuses a food with %s', async (_what, wrong) => {
    expect(await app.refusal(foods.save, { body: { ...typed(), ...wrong } })).toBe('invalid_input')
  })

  it('wins the scans from the product it was copied from, and only one copy can', async () => {
    const [theirs = ''] = await stored(SYRUP)
    expect(await scanned(CODE)).toBe(theirs)
    const mine = typed({ name: 'Syrup, all values', barcode: CODE, copyOf: theirs })
    const { food } = await app.ask(foods.save, { body: mine })
    expect(await scanned(CODE)).toBe(food.id)
    expect(await app.refusal(foods.save, { body: { ...mine, name: 'Syrup once more' } })).toBe('barcode_exists')
  })

  describe('through the form, which shows only one portion and no density', () => {
    const EGG = record({
      name: 'Egg',
      category: 'eggs',
      nutrients: { energy: 143, protein: 12.6, vitamin_d: 2 },
      nutrientFlags: { vitamin_d: 'estimated' },
      density: 1.03,
      servings: [
        { id: 'p1', label: '1 large', quantity: 50, unit: 'g' },
        { id: 'p2', label: '1 medium', quantity: 44, unit: 'g' },
        { id: 'p3', label: '1 cup', quantity: 240, unit: 'ml' },
      ],
      defaultServingId: 'p2',
      ingredientsText: 'egg',
    })

    it('copies a food whole', async () => {
      const [id = ''] = await stored(EGG)
      const { food: egg } = await app.ask(foods.get, { params: { id } })
      const body = { ...toInput(draftOf(egg, false), false, 'portion'), copyOf: id }
      const { food: copy } = await app.ask(foods.save, { body })

      const { category, nutrients, nutrientFlags, density, defaultServingId, ingredientsText } = egg
      expect(copy).toMatchObject({
        source: 'user',
        category,
        nutrients,
        nutrientFlags,
        density,
        defaultServingId,
        ingredientsText,
      })
      expect(copy.servings).toHaveLength(3)
      expect(copy.servings).toEqual(expect.arrayContaining(egg.servings))
    })

    it('keeps what an allergic person must know, in the copy and when it is changed', async () => {
      const scores = { allergens: ['eggs', 'fr:truc'], traces: ['milk'], nutriscore: 'a' }
      const [id = ''] = await stored({ ...EGG, sourceId: 'egg-2', scores })
      const { food: egg } = await app.ask(foods.get, { params: { id } })
      const body = toInput(draftOf(egg, false), false, 'portion')
      const { food: copy } = await app.ask(foods.save, { body: { ...body, copyOf: id } })
      expect(copy.scores).toEqual({ allergens: ['eggs', 'fr:truc'], traces: ['milk'] })
      const { food: changed } = await app.ask(foods.update, {
        params: { id: copy.id },
        body: { ...body, name: 'Ours' },
      })
      expect(changed.scores).toEqual(copy.scores)
    })

    it('changes an own food and loses nothing else of it', async () => {
      const [id = ''] = await stored(EGG)
      const { food: egg } = await app.ask(foods.get, { params: { id } })
      const { food: own } = await app.ask(foods.save, { body: toInput(draftOf(egg, false), false, 'portion') })
      const draft = { ...draftOf(own, false), name: 'Our eggs' }
      const { food: changed } = await app.ask(foods.update, {
        params: { id: own.id },
        body: toInput(draft, false, 'portion'),
      })
      const { updatedAt: _updatedAt, ...rest } = changed
      expect({ ...own, name: 'Our eggs' }).toMatchObject(rest)
    })
  })

  it('changes nothing in the catalogue, and knows no food that is not here', async () => {
    const [theirs = ''] = await stored(SYRUP)
    for (const id of [theirs, NOBODY, 'nonsense']) {
      expect(await app.refusal(foods.update, { params: { id }, body: typed() }), id).toBe('not_found')
      expect(await app.refusal(foods.remove, { params: { id } }), id).toBe('not_found')
      expect(await app.refusal(foods.restore, { params: { id } }), id).toBe('not_found')
    }
  })

  it('lists all that the person made and nothing else, however many, without the deleted ones', async () => {
    const saved: string[] = []
    for (let i = 0; i < 60; i++) {
      const { food } = await app.ask(foods.save, { body: typed({ name: `Muffin ${i}` }) })
      saved.push(food.id)
    }
    await app.ask(foods.remove, { params: { id: saved[0] ?? '' } })
    const { items } = await app.ask(foods.own, {})
    expect(items.map(({ id }) => id).sort()).toEqual(saved.slice(1).sort())
  })

  it('brings a deleted food back into every list, its barcode too, and twice is as good as once', async () => {
    const { food } = await app.ask(foods.save, { body: typed({ barcode: CODE }) })
    const { id } = food
    await app.ask(favourites.save, { params: { foodId: id } })
    await app.ask(foods.remove, { params: { id } })
    expect(await found({ q: 'muffin' })).toEqual([])
    expect(await found({ archived: 'true' })).toEqual(['Carrot muffin'])

    const { food: back } = await app.ask(foods.restore, { params: { id } })
    expect(back).toMatchObject({ id, archivedAt: null })
    expect(await found({ q: 'muffin' })).toEqual(['Carrot muffin'])
    expect(await found({ archived: 'true' })).toEqual([])
    expect(await scanned(CODE)).toBe(id)
    expect((await app.ask(favourites.list, {})).items.map((item) => item.id)).toEqual([id])
    expect(await app.ask(foods.restore, { params: { id } })).toEqual({ food: back })
  })

  it('does not bring back a food whose barcode another one of yours has by now', async () => {
    const { food } = await app.ask(foods.save, { body: typed({ barcode: CODE }) })
    await app.ask(foods.remove, { params: { id: food.id } })
    await app.ask(foods.save, { body: typed({ name: 'New muffin', barcode: CODE }) })
    expect(await app.refusal(foods.restore, { params: { id: food.id } })).toBe('barcode_exists')
  })
})
