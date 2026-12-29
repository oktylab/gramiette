import { describe, expect } from 'vitest'
import { foods } from '@/contracts/foods'
import { it } from '../../plugins/it/ownFoods'
import { owner } from '../../plugins/person'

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
