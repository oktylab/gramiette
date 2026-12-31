import { describe, expect, it } from 'vitest'
import { progressDrinkCharts } from '@/frontend/features/progress/utils/charts/progressDrinkCharts'
import { historyDay } from '../../../../../plugins/builders/historyDays'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('drinkCharts, the drinks of the days', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are only those that somebody drank of', () => {
    expect(progressDrinkCharts([historyDay({ logged: false }), historyDay()], 'metric')).toEqual([])
    const days = [historyDay({ water: 500 }), historyDay({ food: { alcohol: 12 } })]
    expect(progressDrinkCharts(days, 'metric').map(({ id }) => id)).toEqual(['water', 'alcohol'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are litres with the last goal: a day logged without water is 0, one without a log unknown', () => {
    const days = [
      historyDay({ water: 1500, targets: { energy: 2000, water: 2000 } }),
      historyDay({ date: '2026-10-13', targets: { energy: 2000, water: 2500 } }),
      historyDay({ date: '2026-10-14', targets: null, logged: false }),
    ]
    expect(progressDrinkCharts(days, 'metric')[0]).toEqual({
      id: 'water',
      unit: 'l',
      digits: 1,
      goal: 2.5,
      days: [
        { date: '2026-10-12', value: 1.5 },
        { date: '2026-10-13', value: 0 },
        { date: '2026-10-14', value: null },
      ],
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are fluid ounces for who measures so', () => {
    const water = progressDrinkCharts([historyDay({ water: 591.47059125 })], 'imperial').at(0)
    expect(water).toMatchObject({ unit: 'fl oz', digits: 0 })
    expect(water?.days[0]?.value).toBeCloseTo(20)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are none on a day whose food names none, and unknown on one without food', () => {
    const days = [
      historyDay({ food: { caffeine: 80 } }),
      historyDay({ food: {} }),
      historyDay({ logged: false, food: {} }),
    ]
    expect(progressDrinkCharts(days, 'metric')[0]?.days.map((day) => day.value)).toEqual([80, 0, null])
  })
})
