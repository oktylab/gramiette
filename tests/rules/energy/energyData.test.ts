import { describe, expect, it } from 'vitest'
import type { DayInfo } from '@/domain/dayInfo'
import { energyData, type EnergyFacts } from '@/rules/energy/energyData'

const TODAY = '2026-11-10'
const CFG = { lowDayShare: 0.7, measuredFor: 180 }

const look = (facts: Partial<EnergyFacts>, target?: number): ReturnType<typeof energyData> =>
  energyData({ eaten: [], said: [], weights: [], tape: [], creatine: [], ...facts }, TODAY, () => target, CFG)

const ate = (date: string, kcal: number, unknown = 0): EnergyFacts['eaten'][number] => ({ date, kcal, unknown })

const said = (date: string, info: Partial<DayInfo>): EnergyFacts['said'][number] => ({
  date,
  status: null,
  tags: [],
  note: null,
  ...info,
})

const intakes = (facts: Partial<EnergyFacts>): [string, number | undefined][] =>
  look(facts).days.map(({ date, intake }) => [date, intake])

describe('energyData', () => {
  it('knows nothing without facts', () => {
    expect(look({})).toEqual({ days: [], lowDays: [], eaten: null, creatine: false, measured: {}, lastWeight: null })
  })

  it('has every day from the first thing known up to today', () => {
    expect(look({ weights: [{ date: '2026-11-08', weightKg: 80 }] }).days).toEqual([
      { date: '2026-11-08', weightKg: 80 },
      { date: '2026-11-09' },
      { date: '2026-11-10' },
    ])
  })

  it('counts a day nobody spoke about when every entry states its energy, and never today', () => {
    expect(intakes({ eaten: [ate('2026-11-08', 2000), ate('2026-11-09', 1900, 1), ate(TODAY, 900)] })).toEqual([
      ['2026-11-08', 2000],
      ['2026-11-09', undefined],
      [TODAY, undefined],
    ])
  })

  it('believes what the person said about a day', () => {
    const facts = {
      eaten: [ate('2026-11-07', 1500, 1), ate('2026-11-08', 1200)],
      said: [
        said('2026-11-07', { status: 'complete' }),
        said('2026-11-08', { status: 'partial' }),
        said('2026-11-09', { status: 'fast' }),
      ],
    }
    expect(look(facts).days).toEqual([
      { date: '2026-11-07', intake: 1500 },
      { date: '2026-11-08' },
      { date: '2026-11-09', intake: 0, fast: true },
      { date: TODAY },
    ])
  })

  it('tells a changed life from things that only move the scale', () => {
    const facts = {
      said: [said('2026-11-09', { tags: ['salty'] }), said(TODAY, { tags: ['lifeChange'] })],
    }
    expect(look(facts).days).toEqual([
      { date: '2026-11-09', tagged: true },
      { date: TODAY, lifeChange: true },
    ])
  })

  it('asks about a low day of the last two weeks, and keeps it out of the mean', () => {
    // 0.7 of the target of 2000 is 1400
    const facts = {
      eaten: [ate('2026-10-26', 1000), ate('2026-10-27', 1000), ate('2026-11-08', 1400), ate('2026-11-09', 1800)],
    }
    const { lowDays, eaten } = look(facts, 2000)

    expect(lowDays).toEqual([{ date: '2026-10-27', kcal: 1000, usual: 2000 }])
    expect(eaten).toEqual({ kcal: 1600, days: 2 })
  })

  it('takes the newest of each measure, unless it is older than 180 days', () => {
    const tape: EnergyFacts['tape'] = [
      // 180 days before the 10th of November is the 14th of May
      { date: '2026-05-13', kind: 'neck', value: 38 },
      { date: '2026-05-14', kind: 'hips', value: 99 },
      { date: '2026-11-01', kind: 'waist', value: 86 },
      { date: '2026-11-09', kind: 'waist', value: 85 },
      { date: '2026-11-09', kind: 'bodyFat', value: 18 },
      { date: '2026-11-09', kind: 'arm', value: 33 },
    ]
    expect(look({ tape }).measured).toEqual({ hipsCm: 99, waistCm: 85, bodyFatPct: 18 })
  })

  it('marks the days on which creatine water may move', () => {
    const { days, creatine } = look({ creatine: ['2026-11-09'], weights: [{ date: '2026-11-08', weightKg: 80 }] })
    expect(days.map((day) => day.creatine)).toEqual([undefined, true, true])
    expect(creatine).toBe(true)
  })

  it('knows the last weight and its day', () => {
    const weights = [
      { date: '2026-11-01', weightKg: 81 },
      { date: '2026-11-05', weightKg: 80 },
    ]
    expect(look({ weights }).lastWeight).toEqual({ date: '2026-11-05', kg: 80 })
  })
})
