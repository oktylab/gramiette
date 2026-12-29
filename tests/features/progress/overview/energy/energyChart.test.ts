import { describe, expect, it } from 'vitest'
import { energyChart } from '@/features/progress/overview/energy/energyChart'
import type { HistoryDay } from '@/features/progress/data/useHistory'
import { wholeDays } from '@/features/progress/data/wholeDays'
import { energyOf } from '../../../../plugins/builders/energy'
import { formatOf } from '../../../../plugins/builders/formats'
import { historyDay } from '../../../../plugins/builders/historyDays'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('energyChart, the bars of what was eaten', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are one a day in a week, with the target of the day', () => {
    const days = [
      historyDay({ date: '2026-10-12', food: { energy: 1800 } }),
      historyDay({ date: '2026-10-13', food: {}, targets: null }),
    ]
    const { columns, burned } = energyChart(days, null, formatOf())
    expect(columns).toEqual([
      { first: '2026-10-12', value: 1800, quiet: false, target: 2000 },
      { first: '2026-10-13', value: null, quiet: false, target: null },
    ])
    expect(burned).toBeUndefined()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are in the unit of the person', () => {
    // 1000 kcal are 4184 kJ
    const days = [historyDay({ food: { energy: 1000 } })]
    expect(energyChart(days, null, formatOf({ energyUnit: 'kj' })).columns[0]?.value).toBeCloseTo(4184)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('have the burn beside them from the day it is known', () => {
    const days = ['2026-10-12', '2026-10-13', '2026-10-14'].map((date) => historyDay({ date }))
    const point = { scaleKg: 70, tissueKg: 70, trendKg: 70, trendSd: 0, sd: 0, waterKg: 0, intake: null }
    const known = { ...point, burn: 2000, burnDoubt: 100, tagged: false, low: false }
    const from = (...dates: string[]): unknown =>
      energyChart(days, energyOf({ points: dates.map((date) => ({ ...known, date })) }), formatOf()).burned
    const level = { value: 2000, sd: 100 }
    expect(from('2026-10-13', '2026-10-14')).toEqual([null, level, level])
    // one place makes no line
    expect(from('2026-10-14')).toBeUndefined()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
    expect(energyChart(days, energy, formatOf()).columns.map(({ value, quiet }) => [value, quiet])).toEqual([
      [1900, false],
      [700, true],
      [800, true],
    ])
    expect(wholeDays(days, energy).map(({ date }) => date)).toEqual(['2026-10-12'])
  })
})
