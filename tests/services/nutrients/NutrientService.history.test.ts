import { describe, expect, it } from 'vitest'
import { days } from '@/contracts/days'
import { nutrients } from '@/contracts/nutrients'
import { addDays } from '@/domain/days'
import { ateOn, END, tookTablets } from '../../builders/nutrientDays'
import { openApp } from '../../support/openApp'

describe('one nutrient day by day', () => {
  const app = openApp()

  it('has every day of the range, and tells unknown from none', async () => {
    await ateOn(app, '2026-12-01', { energy: 500, iron: 6 })
    await ateOn(app, '2026-12-01', { energy: 300 })
    await ateOn(app, '2026-12-02', { energy: 500 })
    const query = { code: 'iron', from: '2026-12-01', to: '2026-12-03' } as const
    expect(await app.ask(nutrients.history, { query })).toMatchObject({
      ...query,
      unit: 'mg',
      days: [
        { date: '2026-12-01', logged: true, food: 6, supplements: 0, partial: true },
        { date: '2026-12-02', logged: true, food: null, supplements: 0, partial: true },
        { date: '2026-12-03', logged: false, food: null, supplements: 0, partial: false },
      ],
    })
  })

  it('keeps unknown apart from zero, and food apart from tablets', async () => {
    const [d0, d1, d2] = [addDays(END, -3), addDays(END, -2), addDays(END, -1)]
    await ateOn(app, d1, { energy: 1500, vitamin_b9: 300 })
    await ateOn(app, d1, { energy: 700 }, 'Scanned pizza')
    await ateOn(app, d2, { energy: 2000 }, 'Scanned pizza')
    await ateOn(app, END, { energy: 100, vitamin_b9: 0 }, 'Sugar')
    // folic acid counts 1.7 times: 340
    await tookTablets(app, 'vitamin_b9', 200, { days: 1, unit: 'µg', form: 'folic acid' })
    await app.ask(days.save, { params: { date: END }, body: { status: 'partial' } })
    const answer = await app.ask(nutrients.history, { query: { code: 'vitamin_b9', from: d0, to: END } })
    expect(answer).toMatchObject({ code: 'vitamin_b9', unit: 'µg' })
    expect(answer.days).toEqual([
      { date: d0, logged: false, finished: false, food: null, supplements: 0, partial: false },
      { date: d1, logged: true, finished: true, food: 300, supplements: 0, partial: true },
      { date: d2, logged: true, finished: true, food: null, supplements: 0, partial: true },
      { date: END, logged: true, finished: false, food: 0, supplements: 340, partial: false },
    ])
  })

  it('takes sodium too, which has no list of sources', async () => {
    const query = { code: 'sodium', from: '2026-12-01', to: '2026-12-01' } as const
    expect((await app.ask(nutrients.history, { query })).code).toBe('sodium')
  })

  it.each([
    [{}, 'invalid_nutrient'],
    [{ code: 'gold' }, 'invalid_nutrient'],
    [{ code: 'energy' }, 'invalid_nutrient'],
    [{ code: 'iron', from: '2026-12-03', to: '2026-12-01' }, 'invalid_range'],
    [{ code: 'iron', from: 'yesterday', to: '2026-12-01' }, 'invalid_range'],
  ])('refuses %j', async (asked, code) => {
    const query = { from: '2026-12-01', to: '2026-12-03', ...asked }
    expect(await app.refusal(nutrients.history, { query })).toBe(code)
  })
})
