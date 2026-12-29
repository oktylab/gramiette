import { describe, expect } from 'vitest'
import { readings } from '@/contracts/readings'
import { it as base } from '../../plugins/it'

/** `date`: a day of `november` */
const it = base.extend('date', '2026-11-02').extend('november', { from: '2026-11-01', to: '2026-11-30' })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('save', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps one of a kind a day: the last one typed', async ({ app, date, november }) => {
    await app.ask(readings.save, { body: { date, kind: 'weight', value: 82.4, note: 'after a run' } })
    const { item: weight } = await app.ask(readings.save, { body: { date, kind: 'weight', value: 82.1 } })
    await app.ask(readings.save, { body: { date, kind: 'waist', value: 82 } })
    const { item: waist } = await app.ask(readings.save, { body: { date, kind: 'waist', value: 81.5 } })

    const typed = { date, note: null, source: 'typed', sourceApp: null }
    expect(weight).toEqual({ id: weight.id, kind: 'weight', value: 82.1, ...typed })
    expect(waist).toEqual({ id: waist.id, kind: 'waist', value: 81.5, ...typed })
    const { items } = await app.ask(readings.list, { query: november })
    expect(items).toHaveLength(2)
    expect(items).toEqual(expect.arrayContaining([weight, waist]))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has no app behind a typed weight, whatever was sent', async ({ app, date }) => {
    const { item } = await app.ask(readings.save, {
      body: { date, kind: 'weight', value: 79, sourceApp: 'Scale' },
    })
    expect(item).toMatchObject({ source: 'typed', sourceApp: null })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    { kind: 'weight', value: 20 },
    { kind: 'weight', value: 400 },
    { kind: 'neck', value: 0.1 },
    { kind: 'chest', value: 400 },
    { kind: 'bodyFat', value: 75 },
  ] as const)('takes $value for $kind', async (measured, { app, date }) => {
    const { item } = await app.ask(readings.save, { body: { date, ...measured } })
    expect(item).toMatchObject(measured)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['19.9 kg', { kind: 'weight', value: 19.9 }],
    ['400.1 kg', { kind: 'weight', value: 400.1 }],
    ['a weight in words', { kind: 'weight', value: 'eighty' }],
    ['a waist of nothing', { kind: 'waist', value: 0 }],
    ['a waist of 400.1 cm', { kind: 'waist', value: 400.1 }],
    ['75.1 % of fat', { kind: 'bodyFat', value: 75.1 }],
    ['a kind it does not know', { kind: 'ankle', value: 20 }],
    ['no kind', { value: 80 }],
    ['a day that does not exist', { date: '2026-02-30', kind: 'weight', value: 80 }],
    ['a source it does not know', { kind: 'weight', value: 80, source: 'guess' }],
    ['a note of 201 characters', { kind: 'weight', value: 80, note: 'x'.repeat(201) }],
  ] as const)('refuses %s', async ([, body], { app, date }) => {
    expect(await app.refusal(readings.save, { body: { date, ...body } })).toBe('invalid_input')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lists one kind when asked for one', async ({ app, date, november }) => {
    await app.ask(readings.save, { body: { date, kind: 'weight', value: 80 } })
    await app.ask(readings.save, { body: { date, kind: 'bodyFat', value: 24 } })

    const { items } = await app.ask(readings.list, { query: { ...november, kind: 'bodyFat' } })
    expect(items).toMatchObject([{ kind: 'bodyFat', value: 24 }])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lists the days asked for, both ends included, oldest first', async ({ app, november }) => {
    for (const day of ['2026-11-30', '2026-11-01', '2026-10-31', '2026-12-01'])
      await app.ask(readings.save, { body: { date: day, kind: 'weight', value: 80 } })

    const { items } = await app.ask(readings.list, { query: november })
    expect(items.map(({ date }) => date)).toEqual(['2026-11-01', '2026-11-30'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('answers an empty list when nothing was measured', async ({ app, november }) => {
    expect(await app.ask(readings.list, { query: november })).toEqual({ items: [] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes a range of exactly two years', async ({ app }) => {
    expect(await app.ask(readings.list, { query: { from: '2024-01-01', to: '2026-01-01' } })).toEqual({ items: [] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['that ends before it starts', { from: '2026-11-02', to: '2026-11-01' }],
    // 2024-01-01 to 2026-01-02 is 366 + 365 + 1 days
    ['of more than two years', { from: '2024-01-01', to: '2026-01-02' }],
    ['of more than two years, of one kind', { from: '2024-01-01', to: '2026-01-02', kind: 'weight' }],
    ['without an end', { from: '2026-11-01' }],
  ] as const)('refuses a range %s', async ([, query], { app }) => {
    expect(await app.refusal(readings.list, { query })).toBe('invalid_range')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('remove', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['weight', 'waist'] as const)(
    'forgets a deleted %s, and says so the second time',
    async (kind, { app, date, november }) => {
      const { item } = await app.ask(readings.save, { body: { date, kind, value: 80 } })
      await app.ask(readings.remove, { params: { id: item.id } })

      expect(await app.ask(readings.list, { query: november })).toEqual({ items: [] })
      expect(await app.refusal(readings.remove, { params: { id: item.id } })).toBe('not_found')
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['00000000-0000-4000-8000-000000000000', 'not-an-id'])(
    'finds nothing under the id %s',
    async (id, { app }) => {
      expect(await app.refusal(readings.remove, { params: { id } })).toBe('not_found')
    },
  )
})
