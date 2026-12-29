import { describe, expect, it } from 'vitest'
import { drinkCharts } from '@/features/progress/drinks/drinkCharts'
import { historyDay } from '../../../plugins/builders/historyDays'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('drinkCharts, the drinks of the days', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are always the same three, also before anything is logged', () => {
    const three = ['water', 'caffeine', 'alcohol']
    expect(drinkCharts([historyDay({ logged: false })], 'metric').map(({ id }) => id)).toEqual(three)
    expect(drinkCharts([historyDay({ water: 500 })], 'metric').map(({ id }) => id)).toEqual(three)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are litres with the last goal: a day logged without water is 0, one without a log unknown', () => {
    const days = [
      historyDay({ water: 1500, targets: { energy: 2000, water: 2000 } }),
      historyDay({ date: '2026-10-13', targets: { energy: 2000, water: 2500 } }),
      historyDay({ date: '2026-10-14', targets: null, logged: false }),
    ]
    expect(drinkCharts(days, 'metric')[0]).toEqual({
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
    // 29.5735295625 ml each
    const water = drinkCharts([historyDay({ water: 591.47059125 })], 'imperial').at(0)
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
    expect(drinkCharts(days, 'metric')[1]?.days.map((day) => day.value)).toEqual([80, 0, null])
  })
})
