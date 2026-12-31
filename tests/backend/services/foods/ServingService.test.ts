import { describe, expect } from 'vitest'
import { dataFiles } from '@/shared/schemas/profile/dataFiles'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { type ServingInput, servings } from '@/shared/schemas/foods/servings'
import { record } from '../../../plugins/builders/foods'
import { it as base } from '../../../plugins/it'
import { eaten, stored } from '../../../plugins/person'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('butter', ({ app }) => app.stored(record({ name: 'Peanut butter', nutrients: { energy: 600 } })))
  .extend('juice', ({ app }) => app.stored(record({ name: 'Juice', basisUnit: 'ml', nutrients: { energy: 45 } })))
  .extend('heapedSpoon', ({ butter }) => (more: Partial<ServingInput> = {}): ServingInput => ({
    foodId: butter,
    label: 'heaped spoon',
    quantity: 25,
    unit: 'g',
    ...more,
  }))
  .extend('make', ({ app, heapedSpoon }) => async (more?: Partial<ServingInput>) => {
    const { item: serving } = await app.ask(servings.add, { body: heapedSpoon(more) })
    return serving.id
  })
  .extend('sizes', ({ app }) => async () => {
    const { items } = await app.ask(servings.list, {})
    return items.map(({ label, quantity, unit }) => `${label}: ${quantity} ${unit}`)
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('add, the portions a person makes for a food', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are listed, and have another size when the same name comes again', async ({ make, sizes }) => {
    const id = await make()
    await make({ label: 'thin layer', quantity: 8 })
    expect(await make({ quantity: 28 })).toBe(id)
    expect((await sizes()).toSorted()).toEqual(['heaped spoon: 28 g', 'thin layer: 8 g'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are weighed for what is weighed, and poured for what is poured', async ({
    app,
    juice,
    heapedSpoon,
    make,
    sizes,
  }) => {
    expect(await app.refusal(servings.add, { body: heapedSpoon({ unit: 'ml' }) })).toBe('unit_mismatch')
    expect(await app.refusal(servings.add, { body: heapedSpoon({ foodId: juice }) })).toBe('unit_mismatch')
    await make({ foodId: juice, label: 'bottle', quantity: 330, unit: 'ml' })

    await stored(record({ name: 'Juice', basisUnit: 'ml', nutrients: { energy: 45 }, density: 1.05 }))
    await make({ foodId: juice, label: 'carton', quantity: 210 })
    expect((await sizes()).toSorted()).toEqual(['bottle: 330 ml', 'carton: 210 g'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are ten for each food', async ({ app, juice, heapedSpoon, make }) => {
    for (const n of Array(10).keys()) await make({ label: `spoon ${n}` })
    expect(await app.refusal(servings.add, { body: heapedSpoon() })).toBe('too_many')
    await make({ foodId: juice, unit: 'ml' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('still take another size when there are ten', async ({ make, sizes }) => {
    const ids: string[] = []
    for (const n of Array(10).keys()) ids.push(await make({ label: `spoon ${n}` }))
    expect(await make({ label: 'spoon 3', quantity: 31 })).toBe(ids[3])
    expect((await sizes()).filter((size) => !size.endsWith(': 25 g'))).toEqual(['spoon 3: 31 g'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('need a short name, a size up to 10 kg and a food that is here', async ({ app, heapedSpoon }) => {
    const wrong = [
      { label: '' },
      { label: '   ' },
      { label: 'a'.repeat(41) },
      { quantity: 0 },
      { quantity: 10_000.5 },
      { unit: 'cup' },
      { foodId: 'butter' },
    ]
    for (const part of wrong) {
      const body = { ...heapedSpoon(), ...part }
      expect(await app.refusal(servings.add, { body }), JSON.stringify(part)).toBe('invalid_input')
    }
    expect(await app.refusal(servings.add, { body: heapedSpoon({ foodId: crypto.randomUUID() }) })).toBe('not_found')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leave the phone with the rest', async ({ app, butter, make }) => {
    await make()
    const { text } = await app.file(dataFiles.export, {})
    expect(JSON.parse(text)).toMatchObject({
      keptFoods: [{ foodId: butter, starredAt: null, servings: [{ label: 'heaped spoon', quantity: 25 }] }],
    })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('remove, the portions a person made', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('can be eaten, and what was eaten can still be changed when the portion is gone', async ({
    app,
    butter,
    make,
  }) => {
    const id = await make()
    const entry = await eaten(butter, { amount: 2, unit: `serving:${id}` })
    expect(entry).toMatchObject({ equivalentQuantity: 50, equivalentUnit: 'g', nutrients: { energy: 300 } })

    await app.ask(servings.remove, { params: { id } })
    const half = await app.ask(diaryEntries.change, { params: { id: entry.id }, body: { amount: 0.5 } })
    expect(half.item.nutrients).toEqual({ energy: 75 })
    await expect(eaten(butter, { unit: `serving:${id}` })).rejects.toMatchObject({ code: 'no_serving' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are removed once, by the id an entry has for them or by the bare one', async ({ app, make, sizes }) => {
    const [first, second] = [await make(), await make({ label: 'thin layer' })]
    await app.ask(servings.remove, { params: { id: first } })
    await app.ask(servings.remove, { params: { id: second.replace(/^u-/, '') } })
    expect(await sizes()).toEqual([])
    for (const id of [first, second, 'u-', 'spoon'])
      expect(await app.refusal(servings.remove, { params: { id } })).toBe('not_found')
  })
})
