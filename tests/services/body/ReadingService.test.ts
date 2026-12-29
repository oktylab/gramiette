import { describe, expect, it } from 'vitest'
import { readings } from '@/contracts/readings'
import { openApp } from '../../support/openApp'

const NOVEMBER = { from: '2026-11-01', to: '2026-11-30' }
const DAY = '2026-11-02'
const NOBODY = '00000000-0000-4000-8000-000000000000'

describe('ReadingService', () => {
  const app = openApp()

  it('keeps one of a kind a day: the last one typed', async () => {
    await app.ask(readings.save, { body: { date: DAY, kind: 'weight', value: 82.4, note: 'after a run' } })
    const { item: weight } = await app.ask(readings.save, { body: { date: DAY, kind: 'weight', value: 82.1 } })
    await app.ask(readings.save, { body: { date: DAY, kind: 'waist', value: 82 } })
    const { item: waist } = await app.ask(readings.save, { body: { date: DAY, kind: 'waist', value: 81.5 } })

    const typed = { date: DAY, note: null, source: 'typed', sourceApp: null }
    expect(weight).toEqual({ id: weight.id, kind: 'weight', value: 82.1, ...typed })
    expect(waist).toEqual({ id: waist.id, kind: 'waist', value: 81.5, ...typed })
    const { items } = await app.ask(readings.list, { query: NOVEMBER })
    expect(items).toHaveLength(2)
    expect(items).toEqual(expect.arrayContaining([weight, waist]))
  })

  it('lists one kind when asked for one', async () => {
    await app.ask(readings.save, { body: { date: DAY, kind: 'weight', value: 80 } })
    await app.ask(readings.save, { body: { date: DAY, kind: 'bodyFat', value: 24 } })

    const { items } = await app.ask(readings.list, { query: { ...NOVEMBER, kind: 'bodyFat' } })
    expect(items).toMatchObject([{ kind: 'bodyFat', value: 24 }])
  })

  it('lists the days asked for, both ends included, oldest first', async () => {
    for (const date of ['2026-11-30', '2026-11-01', '2026-10-31', '2026-12-01'])
      await app.ask(readings.save, { body: { date, kind: 'weight', value: 80 } })

    const { items } = await app.ask(readings.list, { query: NOVEMBER })
    expect(items.map(({ date }) => date)).toEqual(['2026-11-01', '2026-11-30'])
  })

  it('answers an empty list when nothing was measured', async () => {
    expect(await app.ask(readings.list, { query: NOVEMBER })).toEqual({ items: [] })
  })

  it.each([
    { kind: 'weight', value: 20 },
    { kind: 'weight', value: 400 },
    { kind: 'neck', value: 0.1 },
    { kind: 'chest', value: 400 },
    { kind: 'bodyFat', value: 75 },
  ] as const)('takes $value for $kind', async (measured) => {
    const { item } = await app.ask(readings.save, { body: { date: DAY, ...measured } })
    expect(item).toMatchObject(measured)
  })

  it.each([
    ['19.9 kg', { date: DAY, kind: 'weight', value: 19.9 }],
    ['400.1 kg', { date: DAY, kind: 'weight', value: 400.1 }],
    ['a weight in words', { date: DAY, kind: 'weight', value: 'eighty' }],
    ['a waist of nothing', { date: DAY, kind: 'waist', value: 0 }],
    ['a waist of 400.1 cm', { date: DAY, kind: 'waist', value: 400.1 }],
    ['75.1 % of fat', { date: DAY, kind: 'bodyFat', value: 75.1 }],
    ['a kind it does not know', { date: DAY, kind: 'ankle', value: 20 }],
    ['no kind', { date: DAY, value: 80 }],
    ['a day that does not exist', { date: '2026-02-30', kind: 'weight', value: 80 }],
    ['a source it does not know', { date: DAY, kind: 'weight', value: 80, source: 'guess' }],
    ['a note of 201 characters', { date: DAY, kind: 'weight', value: 80, note: 'x'.repeat(201) }],
  ])('refuses %s', async (_what, body) => {
    expect(await app.refusal(readings.save, { body })).toBe('invalid_input')
  })

  it.each([
    ['that ends before it starts', { from: '2026-11-02', to: '2026-11-01' }],
    // 2024-01-01 to 2026-01-02 is 366 + 365 + 1 days
    ['of more than two years', { from: '2024-01-01', to: '2026-01-02' }],
    ['of more than two years, of one kind', { from: '2024-01-01', to: '2026-01-02', kind: 'weight' }],
    ['without an end', { from: '2026-11-01' }],
  ])('refuses a range %s', async (_what, query) => {
    expect(await app.refusal(readings.list, { query })).toBe('invalid_range')
  })

  it('takes a range of exactly two years', async () => {
    expect(await app.ask(readings.list, { query: { from: '2024-01-01', to: '2026-01-01' } })).toEqual({ items: [] })
  })

  it.each(['weight', 'waist'] as const)('forgets a deleted %s, and says so the second time', async (kind) => {
    const { item } = await app.ask(readings.save, { body: { date: DAY, kind, value: 80 } })
    await app.ask(readings.remove, { params: { id: item.id } })

    expect(await app.ask(readings.list, { query: NOVEMBER })).toEqual({ items: [] })
    expect(await app.refusal(readings.remove, { params: { id: item.id } })).toBe('not_found')
  })

  it.each([NOBODY, 'not-an-id'])('finds nothing under the id %s', async (id) => {
    expect(await app.refusal(readings.remove, { params: { id } })).toBe('not_found')
  })

  it('has no app behind a typed weight, whatever was sent', async () => {
    const { item } = await app.ask(readings.save, {
      body: { date: DAY, kind: 'weight', value: 79, sourceApp: 'Scale' },
    })
    expect(item).toMatchObject({ source: 'typed', sourceApp: null })
  })
})
