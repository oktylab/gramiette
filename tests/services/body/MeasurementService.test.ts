import { describe, expect, it } from 'vitest'
import { measurements } from '@/contracts/measurements'
import { openApp } from '../../support/openApp'

const YEAR = { from: '2026-01-01', to: '2026-12-31' }
const DAY = '2026-10-01'

describe('MeasurementService', () => {
  const app = openApp()

  it('keeps one value per kind and day: the last one logged', async () => {
    await app.ask(measurements.save, { body: { date: DAY, kind: 'waist', value: 82 } })
    await app.ask(measurements.save, { body: { date: DAY, kind: 'waist', value: 81.5 } })
    await app.ask(measurements.save, { body: { date: DAY, kind: 'bodyFat', value: 24 } })

    const { items } = await app.ask(measurements.list, { query: YEAR })
    expect(items.map(({ kind, value }) => [kind, value])).toEqual([
      ['bodyFat', 24],
      ['waist', 81.5],
    ])
  })

  it.each([
    { kind: 'bodyFat', value: 75 },
    { kind: 'waist', value: 400 },
    { kind: 'arm', value: 0.1 },
  ] as const)('takes $kind $value', async (measured) => {
    const { item } = await app.ask(measurements.save, { body: { date: DAY, ...measured } })
    expect(item).toMatchObject(measured)
  })

  it.each([
    ['body fat of 75.1 %', { date: DAY, kind: 'bodyFat', value: 75.1 }],
    ['body fat of 180 %', { date: DAY, kind: 'bodyFat', value: 180 }],
    ['a length of 400.1 cm', { date: DAY, kind: 'waist', value: 400.1 }],
    ['a length of nothing', { date: DAY, kind: 'waist', value: 0 }],
    ['a length below nothing', { date: DAY, kind: 'waist', value: -3 }],
    ['a kind nobody measures', { date: DAY, kind: 'ears', value: 10 }],
    ['a day that does not exist', { date: '2026-02-30', kind: 'waist', value: 80 }],
  ])('refuses %s', async (_what, body) => {
    expect(await app.refusal(measurements.save, { body })).toBe('invalid_input')
  })

  it('refuses a range that ends before it starts', async () => {
    expect(await app.refusal(measurements.list, { query: { from: YEAR.to, to: YEAR.from } })).toBe('invalid_range')
  })

  it('forgets a deleted value, and says so when it is deleted twice', async () => {
    const { item } = await app.ask(measurements.save, { body: { date: DAY, kind: 'waist', value: 82 } })
    await app.ask(measurements.remove, { params: { id: item.id } })

    expect(await app.ask(measurements.list, { query: YEAR })).toEqual({ items: [] })
    expect(await app.refusal(measurements.remove, { params: { id: item.id } })).toBe('not_found')
  })
})
