import { describe, expect } from 'vitest'
import { diary } from '@/contracts/diary'
import { favourites } from '@/contracts/favourites'
import { foods, type OwnFoodInput } from '@/contracts/foods'
import { draftOf, toInput } from '@/features/food/contribute/foodDraft'
import { FoodRepository } from '@/repositories/foods/FoodRepository'
import { plain, record } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it'
import { eaten, owner, stored } from '../../plugins/person'

/**
 * `code`: a barcode; `syrup`: the id of the product in the catalogue that has it; `typed(more)`: a food as the form sends
 * it; `found(query)`: the names a search lists; `scanned(code)`: the id of the food a scan finds
 */
const it = base
  .extend('code', '9780201379624')
  .extend('syrup', async ({ app: _app, code }) => {
    const [id = ''] = await stored(plain(code, 'Syrup', 270, { source: 'off', barcode: code, barcodeAliases: [code] }))
    return id
  })
  .extend('typed', () => (more: Partial<OwnFoodInput> = {}): OwnFoodInput => ({
    name: 'Carrot muffin',
    basisUnit: 'g',
    nutrients: { energy: 320, protein: 6 },
    servings: [],
    ...more,
  }))
  .extend('found', ({ app }) => async (query: Record<string, string>) => {
    const { items } = await app.ask(foods.list, { query })
    return items.map(({ name }) => name)
  })
  .extend('scanned', ({ app: _app }) => async (code: string) => {
    const { scope, user } = await owner()
    return (await scope.use(FoodRepository).byBarcode(user.id, [code]))?.id
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('save', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has a food at once, by name and by barcode', async ({ app, typed, scanned, found }) => {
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

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('marks an energy the other values cannot add up to', async ({ app, typed }) => {
    // 6 g of protein are 24 kcal
    const { food } = await app.ask(foods.save, {
      body: typed({ nutrients: { energy: 320, protein: 6, fat: 0, carbohydrate: 0 } }),
    })
    expect(food.qualityFlags).toEqual(['energy_inconsistent'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a barcode another food has, one that is none, and a food without energy', async ({
    app,
    typed,
    code,
    syrup: _syrup,
  }) => {
    expect(await app.refusal(foods.save, { body: typed({ barcode: code }) })).toBe('barcode_exists')
    expect(await app.refusal(foods.save, { body: typed({ barcode: '123' }) })).toBe('invalid_barcode')
    expect(await app.refusal(foods.save, { body: typed({ nutrients: { protein: 1 } }) })).toBe('energy_required')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['no name', { name: ' ' }],
    ['a value below nothing', { nutrients: { energy: -1 } }],
    ['eleven servings', { servings: Array.from({ length: 11 }, () => ({ label: 'x', quantity: 1, unit: 'g' })) }],
    ['a unit that is none of a label', { basisUnit: 'serving' }],
  ] as const)('refuses a food with %s', async ([, wrong], { app, typed }) => {
    expect(await app.refusal(foods.save, { body: { ...typed(), ...wrong } })).toBe('invalid_input')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('wins the scans from the product it was copied from, and only one copy can', async ({
    app,
    typed,
    scanned,
    code,
    syrup,
  }) => {
    expect(await scanned(code)).toBe(syrup)
    const mine = typed({ name: 'Syrup, all values', barcode: code, copyOf: syrup })
    const { food } = await app.ask(foods.save, { body: mine })
    expect(await scanned(code)).toBe(food.id)
    expect(await app.refusal(foods.save, { body: { ...mine, name: 'Syrup once more' } })).toBe('barcode_exists')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('save and update, through the form, which shows only one portion and no density', () => {
  /** `egg`: a food of the catalogue with all that the form does not show */
  const it = base.extend('egg', async ({ app }) => {
    const [id = ''] = await stored(
      record({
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
        scores: { allergens: ['eggs', 'fr:truc'], traces: ['milk'], nutriscore: 'a' },
      }),
    )
    return (await app.ask(foods.get, { params: { id } })).food
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('copies a food whole', async ({ app, egg }) => {
    const body = { ...toInput(draftOf(egg, false), false, 'portion'), copyOf: egg.id }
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

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps what an allergic person must know, in the copy and when it is changed', async ({ app, egg }) => {
    const body = toInput(draftOf(egg, false), false, 'portion')
    const { food: copy } = await app.ask(foods.save, { body: { ...body, copyOf: egg.id } })
    expect(copy.scores).toEqual({ allergens: ['eggs', 'fr:truc'], traces: ['milk'] })
    const { food: changed } = await app.ask(foods.update, { params: { id: copy.id }, body: { ...body, name: 'Ours' } })
    expect(changed.scores).toEqual(copy.scores)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('changes an own food and loses nothing else of it', async ({ app, egg }) => {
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('update', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([undefined, null])(
    'keeps the ingredients of a food when it is changed and %s is said of them',
    async (none, { app, typed }) => {
      const { food } = await app.ask(foods.save, { body: typed({ ingredientsText: 'flour, carrots' }) })
      const body = typed({ name: 'Glazed carrot muffin', ingredientsText: none })
      const { food: changed } = await app.ask(foods.update, { params: { id: food.id }, body })
      expect(changed).toMatchObject({ name: 'Glazed carrot muffin', ingredientsText: 'flour, carrots' })
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves the days alone that a food was eaten on, whatever becomes of it', async ({ app, typed, found }) => {
    const { id } = (await app.ask(foods.save, { body: typed() })).food
    const { date } = await eaten(id, { amount: 75 })
    const energyOfTheDay = async (): Promise<number | undefined> =>
      (await app.ask(diary.day, { params: { date } })).totals.totals.energy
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

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('frees the barcode that a change takes away', async ({ app, typed, scanned, code }) => {
    const { food } = await app.ask(foods.save, { body: typed({ barcode: code }) })
    await app.ask(foods.update, { params: { id: food.id }, body: typed() })
    expect(await scanned(code)).toBeUndefined()
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('update, remove and restore', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('changes nothing in the catalogue, and knows no food that is not here', async ({ app, typed, syrup }) => {
    for (const id of [syrup, '00000000-0000-4000-8000-000000000000', 'nonsense']) {
      expect(await app.refusal(foods.update, { params: { id }, body: typed() }), id).toBe('not_found')
      expect(await app.refusal(foods.remove, { params: { id } }), id).toBe('not_found')
      expect(await app.refusal(foods.restore, { params: { id } }), id).toBe('not_found')
    }
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('own', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lists all that the person made and nothing else, however many, without the deleted ones', async ({
    app,
    typed,
  }) => {
    const saved: string[] = []
    for (let i = 0; i < 60; i++) {
      const { food } = await app.ask(foods.save, { body: typed({ name: `Muffin ${i}` }) })
      saved.push(food.id)
    }
    await app.ask(foods.remove, { params: { id: saved[0] ?? '' } })
    const { items } = await app.ask(foods.own, {})
    expect(items.map(({ id }) => id).sort()).toEqual(saved.slice(1).sort())
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('restore', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('brings a deleted food back into every list, its barcode too, and twice is as good as once', async ({
    app,
    typed,
    found,
    scanned,
    code,
  }) => {
    const { id } = (await app.ask(foods.save, { body: typed({ barcode: code }) })).food
    await app.ask(favourites.save, { params: { foodId: id } })
    await app.ask(foods.remove, { params: { id } })
    expect(await found({ q: 'muffin' })).toEqual([])
    expect(await found({ archived: 'true' })).toEqual(['Carrot muffin'])

    const { food: back } = await app.ask(foods.restore, { params: { id } })
    expect(back).toMatchObject({ id, archivedAt: null })
    expect(await found({ q: 'muffin' })).toEqual(['Carrot muffin'])
    expect(await found({ archived: 'true' })).toEqual([])
    expect(await scanned(code)).toBe(id)
    expect((await app.ask(favourites.list, {})).items.map((item) => item.id)).toEqual([id])
    expect(await app.ask(foods.restore, { params: { id } })).toEqual({ food: back })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not bring back a food whose barcode another one of yours has by now', async ({ app, typed, code }) => {
    const { food } = await app.ask(foods.save, { body: typed({ barcode: code }) })
    await app.ask(foods.remove, { params: { id: food.id } })
    await app.ask(foods.save, { body: typed({ name: 'New muffin', barcode: code }) })
    expect(await app.refusal(foods.restore, { params: { id: food.id } })).toBe('barcode_exists')
  })
})
