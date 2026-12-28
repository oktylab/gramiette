import { describe, expect, it } from 'vitest'
import { energyChart } from '@/features/progress/overview/energy/energyChart'
import { makeFormat } from '@/page/format/format'
import type { HistoryDay } from '@/features/progress/useHistory'
import { wholeDays } from '@/features/progress/wholeDays'
import { energyOf } from '../../../../builders/energy'
import { historyDay } from '../../../../builders/historyDays'

const fmt = makeFormat({ locale: 'en', energyUnit: 'kcal', unitSystem: 'metric' })

describe('the bars of what was eaten', () => {
  it('are one a day in a week, with the target of the day', () => {
    const days = [
      historyDay({ date: '2026-10-12', food: { energy: 1800 } }),
      historyDay({ date: '2026-10-13', food: {}, targets: null }),
    ]
    const { columns, burned } = energyChart(days, null, fmt)
    expect(columns).toEqual([
      { first: '2026-10-12', value: 1800, quiet: false, target: 2000 },
      { first: '2026-10-13', value: null, quiet: false, target: null },
    ])
    expect(burned).toBeUndefined()
  })

  it('have the supplements of the day in them', () => {
    const days = [historyDay({ food: { energy: 1800 }, supplements: { energy: 120 } })]
    expect(energyChart(days, null, fmt).columns[0]?.value).toBe(1920)
  })

  it('are in the unit of the person', () => {
    const inKj = makeFormat({ locale: 'en', energyUnit: 'kj', unitSystem: 'metric' })
    // 1000 kcal are 4184 kJ
    const days = [historyDay({ food: { energy: 1000 } })]
    expect(energyChart(days, null, inKj).columns[0]?.value).toBeCloseTo(4184)
  })

  it('are light, and out of a week, when little was logged and nobody has said that this was all', () => {
    const point = {
      scaleKg: null,
      tissueKg: 70,
      trendKg: 70,
      trendSd: 0,
      sd: 0,
      waterKg: 0,
      burn: 2000,
      burnDoubt: 100,
    }
    const dayOf = (date: string, energy: number): HistoryDay => historyDay({ date, food: { energy } })
    const days = [dayOf('2026-10-12', 1900), dayOf('2026-10-13', 700), dayOf('2026-10-14', 800)]
    const energy = energyOf({
      points: [
        { ...point, date: '2026-10-12', intake: 1900, tagged: false, low: false },
        { ...point, date: '2026-10-13', intake: 700, tagged: false, low: true },
        // said to be unfinished
        { ...point, date: '2026-10-14', intake: null, tagged: false, low: false },
      ],
    })
    expect(energyChart(days, energy, fmt).columns.map(({ value, quiet }) => [value, quiet])).toEqual([
      [1900, false],
      [700, true],
      [800, true],
    ])
    expect(wholeDays(days, energy).map(({ date }) => date)).toEqual(['2026-10-12'])
  })
})
