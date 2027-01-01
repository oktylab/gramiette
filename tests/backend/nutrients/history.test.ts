import { describe, expect } from 'vitest'
import { addDays } from '@/shared/utils/days'
import { days } from '@/shared/schemas/diary/days'
import { nutrients } from '@/shared/schemas/nutrients/nutrients'
import { it } from '../../plugins/it'
import { ateOn } from '../../plugins/builders/nutrientDays'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('one nutrient day by day', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tells a day without it from one that does not say, and from one nobody logged', async ({ app }) => {
    const [first, second, third, last] = ['2026-10-28', '2026-10-29', '2026-10-30', '2026-10-31'] as const
    await ateOn(app, second, { energy: 1500, vitamin_b9: 200 })
    await ateOn(app, second, { energy: 300, vitamin_b9: 100 }, 'Lentils')
    await ateOn(app, second, { energy: 700 }, 'Scanned pizza')
    await ateOn(app, third, { energy: 2000 }, 'Scanned pizza')
    await ateOn(app, last, { energy: 100, vitamin_b9: 0 }, 'Sugar')
    await app.ask(days.change, { params: { date: last }, body: { status: 'partial' } })
    const query = { from: first, to: last }
    const answer = await app.ask(nutrients.history, { params: { code: 'vitamin_b9' }, query })
    expect(answer).toEqual({
      code: 'vitamin_b9',
      unit: 'µg',
      ...query,
      days: [
        { date: first, logged: false, finished: false, amount: null, partial: false },
        { date: second, logged: true, finished: true, amount: 300, partial: true },
        { date: third, logged: true, finished: true, amount: null, partial: true },
        { date: last, logged: true, finished: false, amount: 0, partial: false },
      ],
    })
    const sodium = await app.ask(nutrients.history, { params: { code: 'sodium' }, query })
    expect(sodium.days, 'what one should have less of has days too').toHaveLength(4)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is refused for what is no nutrient, and for days that are no range', async ({ app }) => {
    const range = { from: '2026-12-01', to: '2026-12-03' }
    const turned = { from: range.to, to: range.from }
    const wrong = [
      ['gold', range, 'invalid_nutrient'],
      ['energy', range, 'invalid_nutrient'],
      ['gold', turned, 'invalid_nutrient'],
      ['iron', turned, 'invalid_range'],
      ['iron', { ...range, from: 'yesterday' }, 'invalid_range'],
      ['iron', { from: addDays(range.to, -800), to: range.to }, 'invalid_range'],
    ] as const
    for (const [code, query, refused] of wrong)
      expect.soft(await app.refusal(nutrients.history, { params: { code }, query }), code).toBe(refused)
  })
})
