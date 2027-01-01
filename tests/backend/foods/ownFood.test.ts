import { describe, expect } from 'vitest'
import { barcodes } from '@/shared/schemas/foods/barcodes'
import { diary } from '@/shared/schemas/diary/diary'
import { favourites } from '@/shared/schemas/foods/favourites'
import { type Food, foods, type OwnFoodInput } from '@/shared/schemas/foods/foods'
import { record } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it'
import { eaten, owner } from '../../plugins/person'
import { network } from '../../plugins/stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('code', '9780201379624')
  .extend('typed', () => (more: Partial<OwnFoodInput> = {}): OwnFoodInput => ({
    name: 'Carrot muffin',
    basisUnit: 'g',
    nutrients: { energy: 320, protein: 6 },
    servings: [],
    ...more,
  }))
  .extend('add', ({ app, typed }) => async (more?: Partial<OwnFoodInput>): Promise<Food> => {
    return (await app.ask(foods.add, { body: typed(more) })).item
  })
  .extend('save', ({ app, typed }) => async (id: string, more?: Partial<OwnFoodInput>): Promise<Food> => {
    return (await app.ask(foods.save, { params: { id }, body: typed(more) })).item
  })
  .extend('found', ({ app }) => async (query: Record<string, string>): Promise<string[]> => {
    return (await app.ask(foods.list, { query })).items.map(({ name }) => name)
  })
  .extend('scanned', ({ app }) => async (code: string): Promise<string | undefined> => {
    network({ '/product/': { status: 404 } })
    const answer = await app.ask(barcodes.get, { params: { code }, query: {} })
    return answer.status === 'found' ? answer.food.id : undefined
  })
  .extend('eggOfOff', ({ app, code }) => {
    const servings = [
      { id: 'p1', label: '1 large', quantity: 50, unit: 'g' as const },
      { id: 'p2', label: '1 medium', quantity: 44, unit: 'g' as const },
      { id: 'p3', label: '1 cup', quantity: 240, unit: 'ml' as const },
    ]
    const scores = { allergens: ['eggs', 'fr:truc'], traces: ['milk'], nutriscore: 'a' }
    return app.stored(
      record({ source: 'off', name: 'Egg', barcode: code, barcodeAliases: [code], servings, scores, density: 1.03 }),
    )
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a food of the person’s own', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is there at once by name and by barcode, and a change leaves the days alone', async ({
    app,
    add,
    save,
    code,
    found,
    scanned,
  }) => {
    const { user } = await owner()
    const food = await add({
      name: 'Fromage frais nature',
      brand: 'Alpage',
      barcode: code,
      servings: [{ label: '1 cup', quantity: 200, unit: 'g' }],
      packageQuantity: 500,
      ingredientsText: 'milk, cultures',
    })
    expect(food).toMatchObject({
      source: 'user',
      brand: 'Alpage',
      barcode: code,
      nutrients: { energy: 320, protein: 6 },
      servings: [{ id: 's1', label: '1 cup', quantity: 200, unit: 'g' }],
      defaultServingId: 's1',
      packageQuantity: 500,
      packageUnit: 'g',
      license: 'own',
      createdBy: user.id,
      archivedAt: null,
      qualityFlags: [],
    })
    const { id } = food
    expect(await app.ask(foods.get, { params: { id } })).toEqual({ item: food })
    expect(await scanned(code)).toBe(id)
    expect(await found({ q: 'fromage frais', mine: 'true' })).toEqual(['Fromage frais nature'])

    const { date, snapshot } = await eaten(id, { amount: 0.15, unit: 'package' })
    expect(snapshot.packageQuantity, 'the entry can still be put right by the pack').toEqual({
      quantity: 500,
      unit: 'g',
    })
    const changed = await save(id, { name: 'Curd', nutrients: { energy: 410, protein: 6, fat: 0, carbohydrate: 0 } })
    expect(changed).toMatchObject({ id, name: 'Curd', brand: null, barcode: null, nutrients: { energy: 410 } })
    expect(changed.qualityFlags, 'more energy than its values add up to').toEqual(['energy_inconsistent'])
    expect(changed.ingredientsText, 'the form does not show it, so it cannot take it away').toBe('milk, cultures')
    expect((await save(id, { name: 'Curd', ingredientsText: null })).ingredientsText).toBe('milk, cultures')
    expect(await scanned(code), 'the code is free again').toBeUndefined()
    expect((await app.ask(diary.get, { params: { date } })).totals.totals.energy).toBe(240)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('can be the copy of a product: whole, with its allergens, and first when it is scanned', async ({
    app,
    code,
    eggOfOff,
    add,
    save,
    scanned,
  }) => {
    expect(await scanned(code)).toBe(eggOfOff)
    const { item: egg } = await app.ask(foods.get, { params: { id: eggOfOff } })
    const [large, medium, cup] = egg.servings.map(({ quantity, ...one }) => ({ ...one, quantity, unit: 'g' as const }))
    const servings = [medium, large, cup].flatMap((one) => one ?? [])
    const shown = {
      name: 'Egg',
      barcode: code,
      category: 'eggs',
      nutrients: { energy: 143, protein: 12.6, vitamin_d: 2 },
      nutrientFlags: { vitamin_d: 'estimated' as const },
      density: 1.03,
      servings,
    }
    const copy = await add({ ...shown, copyOf: eggOfOff })
    expect(copy).toMatchObject({ ...shown, source: 'user', defaultServingId: 'p2' })
    const known = { allergens: ['eggs', 'fr:truc'], traces: ['milk'] }
    expect(copy.scores, 'what an allergic person must know, but no grade').toEqual(known)
    expect(await scanned(code)).toBe(copy.id)
    const again = { name: 'Egg', basisUnit: 'g', nutrients: { energy: 1 }, barcode: code, copyOf: eggOfOff }
    expect(await app.refusal(foods.add, { body: again }), 'only one copy can').toBe('barcode_exists')

    const { updatedAt: _then, ...changed } = await save(copy.id, { ...shown, name: 'Our eggs' })
    expect({ ...copy, name: 'Our eggs' }, 'nothing else changes with the name').toMatchObject(changed)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves every list when it is deleted, and comes back into all of them', async ({
    app,
    code,
    add,
    found,
    scanned,
  }) => {
    const { id } = await add({ barcode: code })
    await app.ask(favourites.save, { params: { id } })
    const { date } = await eaten(id, { amount: 75 })
    await app.ask(foods.remove, { params: { id } })
    expect(await found({ q: 'muffin' })).toEqual([])
    expect(await found({ archived: 'true' })).toEqual(['Carrot muffin'])
    expect((await app.ask(foods.get, { params: { id } })).item.archivedAt).toMatch(/^\d{4}-/)
    expect((await app.ask(diary.get, { params: { date } })).totals.totals.energy, 'it was eaten').toBe(240)

    const { item: back } = await app.ask(foods.restore, { params: { id } })
    expect(back).toMatchObject({ id, archivedAt: null })
    expect(await found({ q: 'muffin' })).toEqual(['Carrot muffin'])
    expect(await found({ archived: 'true' })).toEqual([])
    expect(await scanned(code)).toBe(id)
    expect((await app.ask(favourites.list, {})).items.map((item) => item.id)).toEqual([id])
    expect(await app.ask(foods.restore, { params: { id } }), 'twice is as good as once').toEqual({ item: back })

    await app.ask(foods.remove, { params: { id } })
    await add({ name: 'New muffin', barcode: code })
    expect(await app.refusal(foods.restore, { params: { id } }), 'another one has its code').toBe('barcode_exists')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is refused when it cannot be, and nothing in the catalogue is changed or deleted', async ({
    app,
    typed,
    code,
    eggOfOff,
    add,
  }) => {
    const { id } = await add()
    const wrong: Record<string, [object, string]> = {
      'a barcode another food has': [{ barcode: code }, 'barcode_exists'],
      'a barcode that is none': [{ barcode: '123' }, 'invalid_barcode'],
      'no energy': [{ nutrients: { protein: 1 } }, 'energy_required'],
      'no name': [{ name: ' ' }, 'invalid_input'],
      'a value below nothing': [{ nutrients: { energy: -1 } }, 'invalid_input'],
      'eleven servings': [{ servings: Array(11).fill({ label: 'x', quantity: 1, unit: 'g' }) }, 'invalid_input'],
      'values for a serving': [{ basisUnit: 'serving' }, 'invalid_input'],
    }
    await app.ask(foods.get, { params: { id: eggOfOff } })
    for (const [what, [more, code]] of Object.entries(wrong)) {
      const body = { ...typed(), ...more }
      expect.soft(await app.refusal(foods.add, { body }), what).toBe(code)
      expect.soft(await app.refusal(foods.save, { params: { id }, body }), what).toBe(code)
    }
    for (const other of [eggOfOff, '00000000-0000-4000-8000-000000000000', 'nonsense']) {
      const params = { id: other }
      expect.soft(await app.refusal(foods.save, { params, body: typed() }), other).toBe('not_found')
      expect.soft(await app.refusal(foods.remove, { params }), other).toBe('not_found')
      expect.soft(await app.refusal(foods.restore, { params }), other).toBe('not_found')
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stands with all the others of the person, however many, and with nothing else', async ({
    app,
    eggOfOff: _egg,
    add,
  }) => {
    const saved: string[] = []
    for (let i = 0; i < 60; i++) saved.push((await add({ name: `Muffin ${i}` })).id)
    await app.ask(foods.remove, { params: { id: saved[0] ?? '' } })
    const { items } = await app.ask(foods.own, {})
    expect(items.map(({ id }) => id).sort()).toEqual(saved.slice(1).sort())
  })
})
