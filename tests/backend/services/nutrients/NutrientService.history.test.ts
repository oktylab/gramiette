import { describe, expect } from 'vitest'
import { days } from '@/shared/schemas/diary/days'
import { nutrients } from '@/shared/schemas/nutrients/nutrients'
import { addDays } from '@/shared/utils/days'
import { ateOn, END } from '../../../plugins/builders/nutrientDays'
import { it } from '../../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('history, one nutrient day by day', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has every day of the range, and tells unknown from none', async ({ app }) => {
    await ateOn(app, '2026-12-01', { energy: 500, iron: 6 })
    await ateOn(app, '2026-12-01', { energy: 300 })
    await ateOn(app, '2026-12-02', { energy: 500 })
    const query = { from: '2026-12-01', to: '2026-12-03' }
    expect(await app.ask(nutrients.history, { params: { code: 'iron' }, query })).toMatchObject({
      code: 'iron',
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
    await app.ask(days.change, { params: { date: END }, body: { status: 'partial' } })
    const answer = await app.ask(nutrients.history, { params: { code: 'vitamin_b9' }, query: { from: d0, to: END } })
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
    const query = { from: '2026-12-01', to: '2026-12-01' }
    expect((await app.ask(nutrients.history, { params: { code: 'sodium' }, query })).code).toBe('sodium')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['gold', '2026-12-01', '2026-12-03', 'invalid_nutrient'],
    ['energy', '2026-12-01', '2026-12-03', 'invalid_nutrient'],
    ['gold', '2026-12-03', '2026-12-01', 'invalid_nutrient'],
    ['iron', '2026-12-03', '2026-12-01', 'invalid_range'],
    ['iron', 'yesterday', '2026-12-01', 'invalid_range'],
  ] as const)('refuses %s from %s to %s', async ([code, from, to, refused], { app }) => {
    expect(await app.refusal(nutrients.history, { params: { code }, query: { from, to } })).toBe(refused)
  })
})
