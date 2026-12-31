import { describe, expect, it as base } from 'vitest'
import { energyData, type EnergyData, type EnergyFacts } from '@/backend/utils/energy/energyData'
import { eatenOn, saidOn } from '../../../plugins/builders/energyDays'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend(
  'look',
  () =>
    (facts: Partial<EnergyFacts>, target?: number): EnergyData =>
      energyData({ eaten: [], said: [], weights: [], tape: [], done: [], ...facts }, '2026-11-10', () => target, {
        lowDayShare: 0.7,
        measuredFor: 180,
      }),
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('energyData', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows nothing without facts', ({ look }) => {
    expect(look({})).toEqual({ days: [], lowDays: [], eaten: null, measured: {}, lastWeight: null, recorded: null })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has every day from the first thing known up to today', ({ look }) => {
    expect(look({ weights: [{ date: '2026-11-08', weightKg: 80 }] }).days).toEqual([
      { date: '2026-11-08', weightKg: 80 },
      { date: '2026-11-09' },
      { date: '2026-11-10' },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts a day nobody spoke about when every entry states its energy, and never one of water only, or today', ({
    look,
  }) => {
    const eaten = [
      eatenOn('2026-11-07', 2000),
      eatenOn('2026-11-08', 0),
      eatenOn('2026-11-09', 1900, 1),
      eatenOn('2026-11-10', 900),
    ]
    expect(look({ eaten }).days.map(({ date, intake }) => [date, intake])).toEqual([
      ['2026-11-07', 2000],
      ['2026-11-08', undefined],
      ['2026-11-09', undefined],
      ['2026-11-10', undefined],
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('believes what the person said about a day', ({ look }) => {
    const facts = {
      eaten: [eatenOn('2026-11-07', 1500, 1), eatenOn('2026-11-08', 1200)],
      said: [
        saidOn('2026-11-07', { status: 'complete' }),
        saidOn('2026-11-08', { status: 'partial' }),
        saidOn('2026-11-09', { status: 'fast' }),
      ],
    }
    expect(look(facts).days).toEqual([
      { date: '2026-11-07', intake: 1500 },
      { date: '2026-11-08' },
      { date: '2026-11-09', intake: 0, fast: true },
      { date: '2026-11-10' },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tells a changed life from things that only move the scale', ({ look }) => {
    const facts = {
      said: [saidOn('2026-11-09', { tags: ['salty'] }), saidOn('2026-11-10', { tags: ['lifeChange'] })],
    }
    expect(look(facts).days).toEqual([
      { date: '2026-11-09', tagged: true },
      { date: '2026-11-10', lifeChange: true },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks about a low day of the last two weeks, and keeps it out of the mean', ({ look }) => {
    const facts = {
      eaten: [
        eatenOn('2026-10-26', 1000),
        eatenOn('2026-10-27', 1000),
        eatenOn('2026-11-08', 1400),
        eatenOn('2026-11-09', 1800),
      ],
    }
    const { lowDays, eaten } = look(facts, 2000)

    expect(lowDays).toEqual([{ date: '2026-10-27', kcal: 1000, usual: 2000 }])
    expect(eaten).toEqual({ kcal: 1600, days: 2 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the newest of each measure, unless it is older than 180 days', ({ look }) => {
    const tape: EnergyFacts['tape'] = [
      { date: '2026-05-13', kind: 'neck', value: 38 },
      { date: '2026-05-14', kind: 'hips', value: 99 },
      { date: '2026-11-01', kind: 'waist', value: 86 },
      { date: '2026-11-09', kind: 'waist', value: 85 },
      { date: '2026-11-09', kind: 'bodyFat', value: 18 },
      { date: '2026-11-09', kind: 'arm', value: 33 },
    ]
    expect(look({ tape }).measured).toEqual({ hipsCm: 99, waistCm: 85, bodyFatPct: 18 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows the last weight and its day', ({ look }) => {
    const weights = [
      { date: '2026-11-01', weightKg: 81 },
      { date: '2026-11-05', weightKg: 80 },
    ]
    expect(look({ weights }).lastWeight).toEqual({ date: '2026-11-05', kg: 80 })
  })
})
