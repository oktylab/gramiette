import { describe, expect, it as base } from 'vitest'
import { advise, type Situation } from '@/backend/utils/energy/advice'
import type { Advice } from '@/shared/schemas/energy/energy'
import { believableBurn } from '@/backend/utils/energy/believable'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import type { ModelResult } from '@/backend/utils/energy/model'
import { MEASURED_MAN } from '../../../plugins/builders/bodies'
import { paceOf } from '../../../plugins/builders/energy'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend(
    'ask',
    () =>
      (estimate: Partial<ModelResult>, current: number, more: Partial<Situation> = {}): Advice =>
        advise({
          model: {
            points: [],
            burn: 2480,
            burnSd: 120,
            maintenance: 2600,
            certainty: 0.7,
            tissueKg: 80,
            trendKg: 79.6,
            waterKg: -0.4,
            hiddenKg: 0,
            hiddenSd: 0.4,
            hiddenSure: false,
            trendKgPerWeek: -0.4,
            waterSd: 0.5,
            kgPerWeek: -0.4,
            kgPerWeekSd: 0.1,
            scaleKgPerWeek: -0.4,
            basis: { days: 21, loggedDays: 19, weighIns: 18, waists: 0, meanIntake: 2100 },
            ...estimate,
          },
          pace: paceOf(),
          body: MEASURED_MAN,
          current,
          phaseDays: 60,
          cfg: energyConfig(),
          ...more,
        }),
  )
  .extend('short', { burn: 1700, maintenance: 1800, burnSd: 150 })
  .extend('unchosen', (): Partial<Situation> => ({ pace: paceOf({ kgPerWeek: -0.6 }) }))
  .extend('days', () => (many: number): ModelResult['points'] => {
    const day = { date: '', scaleKg: 80, tissueKg: 80, tissueSd: 0.3, trendKg: 80, trendSd: 0.3, waterKg: 0 }
    return Array.from({ length: many }, () => ({ ...day, burn: 1800, burnSd: 100 }))
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('advise, what a check-in says', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays while the plan works, and else moves part of the way, by how sure it is', ({ ask }) => {
    expect(ask({}, 2100)).toMatchObject({ verdict: 'onTrack', energy: 2100, plan: { kcal: 2086 } })
    const asPlanned = { trendKgPerWeek: -0.35 }
    expect(ask(asPlanned, 2170), 'no small change while it goes as planned').toMatchObject({
      verdict: 'onTrack',
      energy: 2170,
    })
    expect(ask({ trendKgPerWeek: -0.2 }, 2170).verdict, 'the same step when it does not').toBe('eatLess')
    expect(ask(asPlanned, 2300).verdict, 'a larger one').toBe('eatLess')
    expect(ask({ burnSd: 60 }, 2400)).toMatchObject({ verdict: 'eatLess', energy: 2100 })
    expect(ask({ burnSd: 250 }, 2400)).toMatchObject({ verdict: 'eatLess', energy: 2210 })
    const few = { days: 21, loggedDays: 3, weighIns: 2, waists: 0, meanIntake: 2000 }
    expect(ask({ basis: few }, 2200), 'too little to go on').toMatchObject({
      verdict: 'learning',
      energy: 2200,
      notes: ['fewDays', 'fewWeighIns'],
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not cut food for water, and says so only when it is sure of the water', ({ ask }) => {
    const still = { scaleKgPerWeek: 0.05, hiddenKg: 0.9 }
    expect(ask({ ...still, hiddenSure: true }, 2200)).toMatchObject({ verdict: 'water', energy: 2200 })
    expect(ask({ ...still, hiddenSure: false }, 2300).verdict, 'more often the log misses food').toBe('eatLess')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('waits for four weeks of a new goal, unless it goes too fast or under the floor', ({ ask }) => {
    const slow = { kgPerWeek: -0.15, scaleKgPerWeek: -0.3 }
    const quick = { kgPerWeek: -0.6, scaleKgPerWeek: -1.2 }
    for (const phaseDays of [10, 27]) {
      const waits = `day ${phaseDays}`
      expect(ask(slow, 2300, { phaseDays }), waits).toMatchObject({ verdict: 'settling', energy: 2300 })
      expect(ask(quick, 1700, { phaseDays }), waits).toMatchObject({ verdict: 'settling', energy: 1700 })
    }
    expect(ask(quick, 1700, { phaseDays: 28 }).verdict).toBe('eatMore')
    const early = { phaseDays: 10 }
    expect(ask({ kgPerWeek: -0.9, trendKgPerWeek: -0.9 }, 1700, early).verdict).toBe('tooFast')
    expect(ask({ kgPerWeek: -0.9, trendKgPerWeek: -0.4 }, 1700, early).verdict, 'the scale says no').toBe('settling')
    expect(ask({ kgPerWeek: -0.6 }, 1400, early).verdict, 'under the 1500 of a man').toBe('eatMore')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('calls more than 1 % a week too fast, but not when the person set the pace', ({ ask, short, unchosen }) => {
    const fast = { ...short, trendKgPerWeek: -0.9, kgPerWeek: -0.9 }
    const slower = { ...fast, trendKgPerWeek: -0.7 }
    expect(ask(fast, 1000).verdict).toBe('tooFast')
    expect(ask(slower, 1000).verdict).toBe('eatMore')
    expect(ask(fast, 1000, { pace: paceOf({ isOwn: true }) }).verdict).toBe('eatMore')
    expect(ask(fast, 1400, unchosen).verdict, 'however fast the goal was meant to be').toBe('tooFast')
    expect(ask(slower, 1400, unchosen).verdict).toBe('eatMore')
    const held = ask({ ...fast, maintenance: 1400 }, 1300, unchosen)
    expect(held).toMatchObject({ verdict: 'tooFast', plan: { kcal: 1400, limit: 'floor' } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the loss that a limit allows for as planned, and sees no water behind it', ({ ask, short, unchosen }) => {
    const lost = { ...short, scaleKgPerWeek: -0.2, trendKgPerWeek: -0.2, kgPerWeek: -0.4, hiddenSure: true }
    expect(ask(lost, 1500, unchosen)).toMatchObject({ verdict: 'onTrack', plan: { limit: 'floor' } })
    expect(ask({ ...lost, scaleKgPerWeek: -0.1 }, 1500, unchosen).verdict).toBe('water')
    const least = { pace: paceOf({ isOwn: true, kgPerWeek: -0.9 }) }
    const more = { ...lost, scaleKgPerWeek: -0.42, trendKgPerWeek: -0.6, kgPerWeek: -0.8 }
    expect(ask(more, 800, least)).toMatchObject({ verdict: 'onTrack', plan: { limit: 'least' } })
    expect(ask({ ...more, scaleKgPerWeek: -0.3 }, 800, least).verdict).toBe('water')

    const under = ask({ burn: 1400, maintenance: 1400, kgPerWeek: 0 }, 1500)
    expect(under, 'a burn under the floor').toMatchObject({ plan: { kcal: 1400, limit: 'floor' } })
    expect(under.notes).toContain('floor')
    expect(under.energy).toBeLessThanOrEqual(1500)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves calories that somebody set, and gives food at once to who must not diet', ({ ask, short }) => {
    const set = { pace: paceOf({ isOwn: true, kcalPerDay: 1400 }), phaseDays: 10 }
    const lost = { trendKgPerWeek: -1.1, kgPerWeek: -1.1 }
    const stays = { verdict: 'onTrack', energy: 1400, plan: { kcal: 1400 } }
    expect(ask(lost, 1400, set)).toMatchObject(stays)
    expect(ask({ ...lost, ...short }, 1400, set), 'however low').toMatchObject(stays)

    const body = { ...MEASURED_MAN, sex: 'female', lifeStage: 'pregnant2' } as const
    const pregnant = ask({}, 2400, { pace: paceOf({ kgPerWeek: 0, block: 'pregnant' }), phaseDays: 5, body })
    expect(pregnant.verdict).toBe('eatMore')
    expect(pregnant.notes).toContain('pregnant')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names a deficit over 500 kcal to who trains, and a burn that no such body has', ({ ask, days }) => {
    const trains = { body: { ...MEASURED_MAN, trainingDays: 3 } }
    const cfg = { ...energyConfig(), deficitNote: 0 }
    expect(ask({}, 2090, trains).notes).toContain('bigDeficit')
    expect(ask({}, 2110, trains).notes).not.toContain('bigDeficit')
    expect(ask({}, 2090).notes, 'who does not train').not.toContain('bigDeficit')
    expect(ask({}, 2090, { ...trains, cfg }).notes, 'switched off').not.toContain('bigDeficit')

    const body = { ...MEASURED_MAN, heightCm: 178 }
    expect(believableBurn(body)).toMatchObject({ usual: 3009, low: 1879 })
    const says = (estimate: Partial<ModelResult>, age = 30): boolean => {
      const known = { burn: 1800, maintenance: 1800, points: days(28), ...estimate }
      return ask(known, 1700, { body: { ...body, age } }).notes.includes('logShort')
    }
    expect(says({}), 'the log misses food').toBe(true)
    expect(says({ burn: 1900 }), 'a burn there is').toBe(false)
    expect(says({ points: days(27) }), 'less than four weeks').toBe(false)
    expect(says({ burnSd: 210 }), 'not sure yet').toBe(false)
    expect(says({}, 17), 'nobody measured the young').toBe(false)
  })
})
