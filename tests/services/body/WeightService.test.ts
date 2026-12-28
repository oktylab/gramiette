import { describe, expect, it } from 'vitest'
import { bodyWeights } from '@/contracts/bodyWeights'
import { openApp } from '../../support/openApp'

const NOVEMBER = { from: '2026-11-01', to: '2026-11-30' }
const DAY = '2026-11-02'
const NOBODY = '00000000-0000-4000-8000-000000000000'

describe('WeightService', () => {
  const app = openApp()

  it('keeps one weight a day: the last one typed', async () => {
    await app.ask(bodyWeights.save, { body: { date: DAY, weightKg: 82.4, note: 'after a run' } })
    const { item } = await app.ask(bodyWeights.save, { body: { date: DAY, weightKg: 82.1 } })

    expect(item).toEqual({ id: item.id, date: DAY, weightKg: 82.1, note: null, source: 'typed', sourceApp: null })
    expect(await app.ask(bodyWeights.list, { query: NOVEMBER })).toEqual({ items: [item] })
  })

  it('lists the days asked for, both ends included, oldest first', async () => {
    for (const date of ['2026-11-30', '2026-11-01', '2026-10-31', '2026-12-01'])
      await app.ask(bodyWeights.save, { body: { date, weightKg: 80 } })

    const { items } = await app.ask(bodyWeights.list, { query: NOVEMBER })
    expect(items.map(({ date }) => date)).toEqual(['2026-11-01', '2026-11-30'])
  })

  it('answers an empty list when nobody weighed', async () => {
    expect(await app.ask(bodyWeights.list, { query: NOVEMBER })).toEqual({ items: [] })
  })

  it.each([20, 400])('takes %d kg', async (weightKg) => {
    const { item } = await app.ask(bodyWeights.save, { body: { date: DAY, weightKg } })
    expect(item.weightKg).toBe(weightKg)
  })

  it.each([
    ['19.9 kg', { date: DAY, weightKg: 19.9 }],
    ['400.1 kg', { date: DAY, weightKg: 400.1 }],
    ['a weight in words', { date: DAY, weightKg: 'eighty' }],
    ['a day that does not exist', { date: '2026-02-30', weightKg: 80 }],
    ['a source it does not know', { date: DAY, weightKg: 80, source: 'guess' }],
    ['a note of 201 characters', { date: DAY, weightKg: 80, note: 'x'.repeat(201) }],
  ])('refuses %s', async (_what, body) => {
    expect(await app.refusal(bodyWeights.save, { body })).toBe('invalid_input')
  })

  it.each([
    ['that ends before it starts', { from: '2026-11-02', to: '2026-11-01' }],
    // 2024-01-01 to 2026-01-02 is 366 + 365 + 1 days
    ['of more than two years', { from: '2024-01-01', to: '2026-01-02' }],
    ['without an end', { from: '2026-11-01' }],
  ])('refuses a range %s', async (_what, query) => {
    expect(await app.refusal(bodyWeights.list, { query })).toBe('invalid_range')
  })

  it('takes a range of exactly two years', async () => {
    expect(await app.ask(bodyWeights.list, { query: { from: '2024-01-01', to: '2026-01-01' } })).toEqual({ items: [] })
  })

  it('forgets a deleted weight, and says so when it is deleted twice', async () => {
    const { item } = await app.ask(bodyWeights.save, { body: { date: DAY, weightKg: 80 } })
    await app.ask(bodyWeights.remove, { params: { id: item.id } })

    expect(await app.ask(bodyWeights.list, { query: NOVEMBER })).toEqual({ items: [] })
    expect(await app.refusal(bodyWeights.remove, { params: { id: item.id } })).toBe('not_found')
  })

  it.each([NOBODY, 'not-an-id'])('finds nothing under the id %s', async (id) => {
    expect(await app.refusal(bodyWeights.remove, { params: { id } })).toBe('not_found')
  })

  it('has no app behind a typed weight, whatever was sent', async () => {
    const { item } = await app.ask(bodyWeights.save, { body: { date: DAY, weightKg: 79, sourceApp: 'Scale' } })
    expect(item).toMatchObject({ source: 'typed', sourceApp: null })
  })
})
