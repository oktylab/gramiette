import { describe, expect } from 'vitest'
import { diaryEntries, type Entry } from '@/contracts/diaryEntries'
import type { Sent } from '@/core/endpoint'
import { it as base } from '../../plugins/it/entries'
import { stored } from '../../plugins/person'
import { phoneWith } from '../../plugins/rawRows'

type Change = Sent<typeof diaryEntries.change>['body']

/** `change(id, body)`: the changed entry */
const it = base.extend('change', ({ app }) => async (id: string, body: Change): Promise<Entry> => {
  return (await app.ask(diaryEntries.change, { params: { id }, body })).entry
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('change', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('works a new amount out from the copy, not from the food of today', async ({ buckwheat, log, change }) => {
    const { id } = await log({})
    await stored({ ...buckwheat, nutrients: { energy: 341 } })

    const changed = await change(id, { amount: 2 })

    expect(changed.nutrients.energy).toBeCloseTo(1120)
    expect(changed.snapshot.nutrients.energy).toBe(350)
    expect((await log({ amount: 100, unit: 'g' })).nutrients.energy).toBe(341)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves alone what is not sent', async ({ log, change }) => {
    const before = await log({ note: 'warm', estimated: true })
    const { updatedAt: _updatedAt, ...after } = await change(before.id, { mealSlot: 'lunch', date: '2026-10-02' })
    expect({ ...before, mealSlot: 'lunch', date: '2026-10-02' }).toMatchObject(after)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('forgets a note that is sent as null', async ({ log, change }) => {
    const { id } = await log({ note: 'warm' })
    expect((await change(id, { note: null })).note).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['a meal the person does not have', {}, { mealSlot: 'brunch' }, 'unknown_meal'],
    ['a unit it does not know', {}, { unit: 'stones' }, 'unknown_unit'],
    ['a volume of what is weighed', {}, { unit: 'ml' }, 'needs_density'],
    ['a portion its food does not have', {}, { unit: 'serving:odd' }, 'no_serving'],
    [
      'grams of what is only counted',
      { foodId: null, custom: { name: 'Buckwheat', nutrients: { energy: 560 } } },
      { unit: 'g' },
      'serving_basis',
    ],
  ] as const)('refuses %s, and changes nothing', async ([, logged, body, code], { app, date, log, namesOn }) => {
    const { id } = await log(logged)
    expect(await app.refusal(diaryEntries.change, { params: { id }, body })).toBe(code)
    expect(await namesOn(date)).toEqual([['breakfast', 'Buckwheat']])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses another unit for an amount without end, which a file can bring', async ({ app }) => {
    const id = '00000000-0000-4000-8000-000000000001'
    await phoneWith(async (add) => {
      await add('profiles', { id, settings: {} })
      const eaten = { name: 'Rice', amount: 'Infinity', unit: 'g', nutrients: {}, snapshot: { name: 'Rice' } }
      await add('diary_entries', {
        id,
        user_id: id,
        date: '2026-10-01',
        meal_slot: 'lunch',
        source_kind: 'search',
        ...eaten,
      })
    })
    expect(await app.refusal(diaryEntries.change, { params: { id }, body: { unit: 'kg' } })).toBe('invalid_amount')
  })
})
