import { describe, expect, it } from 'vitest'
import { drinkCharts } from '@/features/progress/intake/drinkCharts'
import { historyDay } from '../../../builders/historyDays'

const ids = (...args: Parameters<typeof drinkCharts>): string[] => drinkCharts(...args).map((chart) => chart.id)

describe('the drinks of the days', () => {
  it('leave out what nobody ever logged', () => {
    expect(ids([historyDay()], 'metric')).toEqual([])
    expect(ids([historyDay({ water: 500 }), historyDay({ supplements: { caffeine: 200 } })], 'metric')).toEqual([
      'water',
      'caffeine',
    ])
  })

  it('are litres with the last goal: a day logged without water is 0, one without a log unknown', () => {
    const days = [
      historyDay({ water: 1500, targets: { energy: 2000, water: 2000 } }),
      historyDay({ date: '2026-10-13', targets: { energy: 2000, water: 2500 } }),
      historyDay({ date: '2026-10-14', targets: null, logged: false }),
    ]
    expect(drinkCharts(days, 'metric')).toEqual([
      {
        id: 'water',
        unit: 'l',
        digits: 1,
        goal: 2.5,
        days: [
          { date: '2026-10-12', value: 1.5 },
          { date: '2026-10-13', value: 0 },
          { date: '2026-10-14', value: null },
        ],
      },
    ])
  })

  it('are fluid ounces for who measures so', () => {
    // 29.5735295625 ml each
    const water = drinkCharts([historyDay({ water: 591.47059125 })], 'imperial').at(0)
    expect(water).toMatchObject({ unit: 'fl oz', digits: 0 })
    expect(water?.days[0]?.value).toBeCloseTo(20)
  })

  it('add food and supplements, and know nothing of a day without either', () => {
    const days = [
      historyDay({ food: { caffeine: 80 }, supplements: { caffeine: 200 } }),
      historyDay({ food: {} }),
      historyDay({ logged: false, food: {} }),
    ]
    expect(drinkCharts(days, 'metric')[0]?.days.map((day) => day.value)).toEqual([280, 0, null])
  })
})
