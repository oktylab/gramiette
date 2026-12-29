import { beforeEach, describe, expect, it } from 'vitest'
import { dataFiles } from '@/contracts/dataFiles'
import { diaryEntries } from '@/contracts/diaryEntries'
import { type ServingInput, servings } from '@/contracts/servings'
import { record } from '../../builders/foods'
import { openApp } from '../../support/openApp'
import { eaten, stored } from '../../support/person'

const PEANUT_BUTTER = record({ name: 'Peanut butter', nutrients: { energy: 600 } })
const JUICE = record({ name: 'Juice', basisUnit: 'ml', nutrients: { energy: 45 } })

describe('the portions a person makes for a food', () => {
  const app = openApp()
  let butter = ''
  let juice = ''
  beforeEach(async () => {
    ;[butter = '', juice = ''] = await stored(PEANUT_BUTTER, JUICE)
  })

  const heapedSpoon = (more: Partial<ServingInput> = {}): ServingInput => ({
    foodId: butter,
    label: 'heaped spoon',
    quantity: 25,
    unit: 'g',
    ...more,
  })
  const make = async (more?: Partial<ServingInput>): Promise<string> =>
    (await app.ask(servings.save, { body: heapedSpoon(more) })).serving.id
  const sizes = async (): Promise<string[]> =>
    (await app.ask(servings.list, {})).items.map(({ label, quantity, unit }) => `${label}: ${quantity} ${unit}`)

  it('are listed, and have another size when the same name comes again', async () => {
    const id = await make()
    await make({ label: 'thin layer', quantity: 8 })
    expect(await make({ quantity: 28 })).toBe(id)
    expect((await sizes()).toSorted()).toEqual(['heaped spoon: 28 g', 'thin layer: 8 g'])
  })

  it('can be eaten, and what was eaten can still be changed when the portion is gone', async () => {
    const id = await make()
    const entry = await eaten(butter, { amount: 2, unit: `serving:${id}` })
    // two times 25 g of 6 kcal
    expect(entry).toMatchObject({ equivalentQuantity: 50, equivalentUnit: 'g', nutrients: { energy: 300 } })

    await app.ask(servings.remove, { params: { id } })
    const half = await app.ask(diaryEntries.change, { params: { id: entry.id }, body: { amount: 0.5 } })
    expect(half.entry.nutrients).toEqual({ energy: 75 })
    await expect(eaten(butter, { unit: `serving:${id}` })).rejects.toMatchObject({ status: 422 })
  })

  it('are removed once, by the id an entry has for them or by the bare one', async () => {
    const [first, second] = [await make(), await make({ label: 'thin layer' })]
    await app.ask(servings.remove, { params: { id: first } })
    await app.ask(servings.remove, { params: { id: second.replace(/^u-/, '') } })
    expect(await sizes()).toEqual([])
    for (const id of [first, second, 'u-', 'spoon'])
      expect(await app.refusal(servings.remove, { params: { id } })).toBe('not_found')
  })

  it('are weighed for what is weighed, and poured for what is poured', async () => {
    const refusal = (more: Partial<ServingInput>): Promise<string> =>
      app.refusal(servings.save, { body: heapedSpoon(more) })
    expect(await refusal({ unit: 'ml' })).toBe('unit_mismatch')
    expect(await refusal({ foodId: juice })).toBe('unit_mismatch')
    await make({ foodId: juice, label: 'bottle', quantity: 330, unit: 'ml' })

    // both ways once a ml of it has a weight
    await stored({ ...JUICE, density: 1.05 })
    await make({ foodId: juice, label: 'carton', quantity: 210 })
    expect((await sizes()).toSorted()).toEqual(['bottle: 330 ml', 'carton: 210 g'])
  })

  it('are ten for each food', async () => {
    for (const n of Array(10).keys()) await make({ label: `spoon ${n}` })
    expect(await app.refusal(servings.save, { body: heapedSpoon() })).toBe('too_many')
    await make({ foodId: juice, unit: 'ml' })
  })

  it('still take another size when there are ten', async () => {
    const ids: string[] = []
    for (const n of Array(10).keys()) ids.push(await make({ label: `spoon ${n}` }))
    expect(await make({ label: 'spoon 3', quantity: 31 })).toBe(ids[3])
    expect((await sizes()).filter((size) => !size.endsWith(': 25 g'))).toEqual(['spoon 3: 31 g'])
  })

  it('need a short name, a size up to 10 kg and a food that is here', async () => {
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
      expect(await app.refusal(servings.save, { body }), JSON.stringify(part)).toBe('invalid_input')
    }
    expect(await app.refusal(servings.save, { body: heapedSpoon({ foodId: crypto.randomUUID() }) })).toBe('not_found')
  })

  it('leave the phone with the rest', async () => {
    await make()
    const { text } = await app.file(dataFiles.export, {})
    expect(JSON.parse(text)).toMatchObject({
      keptFoods: [{ foodId: butter, starredAt: null, servings: [{ label: 'heaped spoon', quantity: 25 }] }],
    })
  })
})
