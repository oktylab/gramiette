import { describe, expect } from 'vitest'
import { days } from '@/contracts/days'
import { nutrients } from '@/contracts/nutrients'
import { addDays } from '@/domain/days'
import { ateOn, END } from '../../plugins/builders/nutrientDays'
import { it } from '../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('history, one nutrient day by day', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has every day of the range, and tells unknown from none', async ({ app }) => {
    await ateOn(app, '2026-12-01', { energy: 500, iron: 6 })
    await ateOn(app, '2026-12-01', { energy: 300 })
    await ateOn(app, '2026-12-02', { energy: 500 })
    const query = { code: 'iron', from: '2026-12-01', to: '2026-12-03' } as const
    expect(await app.ask(nutrients.history, { query })).toMatchObject({
      ...query,
      unit: 'mg',
      days: [
        { date: '2026-12-01', logged: true, amount: 6, partial: true },
        { date: '2026-12-02', logged: true, amount: null, partial: true },
        { date: '2026-12-03', logged: false, amount: null, partial: false },
      ],
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps unknown apart from zero', async ({ app }) => {
    const [d0, d1, d2] = [addDays(END, -3), addDays(END, -2), addDays(END, -1)]
    await ateOn(app, d1, { energy: 1500, vitamin_b9: 300 })
    await ateOn(app, d1, { energy: 700 }, 'Scanned pizza')
    await ateOn(app, d2, { energy: 2000 }, 'Scanned pizza')
    await ateOn(app, END, { energy: 100, vitamin_b9: 0 }, 'Sugar')
    await app.ask(days.save, { params: { date: END }, body: { status: 'partial' } })
    const answer = await app.ask(nutrients.history, { query: { code: 'vitamin_b9', from: d0, to: END } })
    expect(answer).toMatchObject({ code: 'vitamin_b9', unit: 'µg' })
    expect(answer.days).toEqual([
      { date: d0, logged: false, finished: false, amount: null, partial: false },
      { date: d1, logged: true, finished: true, amount: 300, partial: true },
      { date: d2, logged: true, finished: true, amount: null, partial: true },
      { date: END, logged: true, finished: false, amount: 0, partial: false },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes sodium too, which has no list of sources', async ({ app }) => {
    const query = { code: 'sodium', from: '2026-12-01', to: '2026-12-01' } as const
    expect((await app.ask(nutrients.history, { query })).code).toBe('sodium')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    [{}, 'invalid_nutrient'],
    [{ code: 'gold' }, 'invalid_nutrient'],
    [{ code: 'energy' }, 'invalid_nutrient'],
    [{ code: 'iron', from: '2026-12-03', to: '2026-12-01' }, 'invalid_range'],
    [{ code: 'iron', from: 'yesterday', to: '2026-12-01' }, 'invalid_range'],
  ] as const)('refuses %j', async ([asked, code], { app }) => {
    const query = { from: '2026-12-01', to: '2026-12-03', ...asked }
    expect(await app.refusal(nutrients.history, { query })).toBe(code)
  })
})
