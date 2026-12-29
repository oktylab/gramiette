// The check-in's verdict, and the notes that come with it.
import { describe, expect, it as base } from 'vitest'
import { DEFAULT_ENERGY_CONFIG as C } from '@/config/settings/energy'
import { type Advice, advise, type Situation } from '@/rules/energy/advice'
import { believableBurn } from '@/rules/energy/believable'
import type { Person } from '@/rules/energy/burn'
import { planEnergy } from '@/rules/energy/plan'
import { eatsTooLittle } from '@/rules/energy/lowEnergy'
import type { ModelResult } from '@/rules/energy/model'
import { proposeFor } from '@/rules/energy/propose'
import { MAN, MEASURED_MAN } from '../../plugins/builders/bodies'
import { paceOf } from '../../plugins/builders/energy'

/**
 * `ask(estimate, current, more)`: the check-in of a man of 80 kg after 60 days, on `current` kcal, with an estimate that
 * says he loses 0.4 kg a week; `short`: a burn of 1800, for which 0.4 kg a week would mean 1286, the share limit 1260 and
 * the floor for men 1500; `lean`: 63 kg lean, with 103 kcal of training a day; `eats(person, kcal, days)`: is it too little
 */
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
          cfg: C,
          ...more,
        }),
  )
  .extend('short', { burn: 1700, maintenance: 1800, burnSd: 150 })
  .extend('lean', (): Person => ({ ...MAN, weightKg: 70, trainingDays: 3, measured: { bodyFatPct: 10 } }))
  .extend(
    'eats',
    () =>
      (person: Person, kcal: number, days = 12): boolean =>
        eatsTooLittle(person, { kcal, days }, C),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('advise, the verdict', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays when the plan works', ({ ask }) =>
    expect(ask({}, 2100)).toMatchObject({ verdict: 'onTrack', energy: 2100, plan: { kcal: 2086 } }))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not cut calories because of water', ({ ask }) =>
    expect(ask({ scaleKgPerWeek: 0.05, hiddenKg: 0.9, hiddenSure: true }, 2200)).toMatchObject({
      verdict: 'water',
      energy: 2200,
    }))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('never says water hides a loss on a guess: a flat scale is more often a log that misses food', ({ ask }) =>
    expect(ask({ scaleKgPerWeek: 0.05, hiddenKg: 0.9, hiddenSure: false }, 2300).verdict).toBe('eatLess'))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('moves part of the way, by how sure it is', ({ ask }) => {
    // trust = 300² ÷ (300² + sd²): 0.96 at 60, 0.59 at 250
    expect(ask({ burnSd: 60 }, 2400)).toMatchObject({ verdict: 'eatLess', energy: 2100 }) // 2400 - 0.96 × 314
    expect(ask({ burnSd: 250 }, 2400)).toMatchObject({ verdict: 'eatLess', energy: 2210 }) // 2400 - 0.59 × 314
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('in the first four weeks waits in both directions', ({ ask }) => {
    for (const phaseDays of [10, 27]) {
      expect(ask({ kgPerWeek: -0.15, scaleKgPerWeek: -0.3 }, 2300, { phaseDays })).toMatchObject({
        verdict: 'settling',
        energy: 2300,
      })
      expect(ask({ kgPerWeek: -0.6, scaleKgPerWeek: -1.2 }, 1700, { phaseDays })).toMatchObject({
        verdict: 'settling',
        energy: 1700,
      })
    }
    expect(ask({ kgPerWeek: -0.6 }, 1700, { phaseDays: 28 }).verdict).toBe('eatMore')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('but not when it goes too fast, or under the floor', ({ ask }) => {
    expect(ask({ kgPerWeek: -0.9, trendKgPerWeek: -0.9 }, 1700, { phaseDays: 10 }).verdict).toBe('tooFast') // over 1 % a week
    // the sum says so, the scale does not: food is missing from the log
    expect(ask({ kgPerWeek: -0.9, trendKgPerWeek: -0.4 }, 1700, { phaseDays: 10 }).verdict).toBe('settling')
    expect(ask({ kgPerWeek: -0.6 }, 1400, { phaseDays: 10 }).verdict).toBe('eatMore')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('never holds back food from someone who must not diet', ({ ask }) => {
    const body: Person = { ...MEASURED_MAN, sex: 'female', lifeStage: 'pregnant2' }
    const a = ask({}, 2400, { pace: paceOf({ kgPerWeek: 0, block: 'pregnant' }), phaseDays: 5, body })
    expect(a.verdict).toBe('eatMore')
    expect(a.notes).toContain('pregnant')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says when there is too little to go on', ({ ask }) =>
    expect(ask({ basis: { days: 21, loggedDays: 3, weighIns: 2, waists: 0, meanIntake: 2000 } }, 2200)).toMatchObject({
      verdict: 'learning',
      energy: 2200,
      notes: ['fewDays', 'fewWeighIns'],
    }))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the loss that a limit allows for as planned, and sees no water behind it', ({ ask }) => {
    // 0.6 kg a week would mean 1800 - 771 = 1029 kcal; the floor leaves 1500, a gap of 300 x 0.76 x 7 / 6832 = 0.23 kg
    const older = { pace: paceOf({ kgPerWeek: -0.6 }) }
    const lost = {
      burn: 1700,
      maintenance: 1800,
      scaleKgPerWeek: -0.2,
      trendKgPerWeek: -0.2,
      kgPerWeek: -0.4,
      hiddenSure: true,
    }
    expect(ask(lost, 1500, older)).toMatchObject({ verdict: 'onTrack', plan: { limit: 'floor' } })
    // half of 0.23 is 0.12: a scale that falls by 0.1 does hide something
    expect(ask({ ...lost, scaleKgPerWeek: -0.1 }, 1500, older).verdict).toBe('water')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('calls more than 1 % a week too fast when a limit allows less, however fast the goal was meant to be', ({
    ask,
  }) => {
    // 1.6 x 0.6 is 0.96 kg a week, 1 % of 80 kg is 0.8
    const older = { pace: paceOf({ kgPerWeek: -0.6 }) }
    const fast = { burn: 1700, maintenance: 1800, trendKgPerWeek: -0.9, kgPerWeek: -0.9 }
    expect(ask(fast, 1400, older).verdict).toBe('tooFast')
    expect(ask({ ...fast, trendKgPerWeek: -0.7 }, 1400, older).verdict).toBe('eatMore')
    // no loss is planned under the floor, and this one is too fast all the same
    expect(ask({ ...fast, maintenance: 1400 }, 1300, older)).toMatchObject({
      verdict: 'tooFast',
      plan: { kcal: 1400, limit: 'floor' },
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('losing with a burn under the floor: holds and says why', ({ ask }) => {
    const a = ask({ burn: 1400, maintenance: 1400, kgPerWeek: 0 }, 1500)
    expect(a.plan).toMatchObject({ kcal: 1400, limit: 'floor' })
    expect(a.notes).toContain('floor')
    expect(a.energy).toBeLessThanOrEqual(1500)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the loss that the least food allows for as planned, and sees no water behind it', ({ ask }) => {
    // 0.9 kg a week would mean 1800 - 1156 = 644 kcal; 800 is a gap of 1000 x 0.76 x 7 / 6832 = 0.78 kg
    const held = { pace: paceOf({ isOwn: true, kgPerWeek: -0.9 }) }
    const lost = {
      burn: 1700,
      maintenance: 1800,
      scaleKgPerWeek: -0.42,
      trendKgPerWeek: -0.6,
      kgPerWeek: -0.8,
      hiddenSure: true,
    }
    expect(ask(lost, 800, held)).toMatchObject({ verdict: 'onTrack', plan: { limit: 'least' } })
    // half of 0.78 is 0.39: a scale that falls by 0.3 does hide something
    expect(ask({ ...lost, scaleKgPerWeek: -0.3 }, 800, held).verdict).toBe('water')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('calls more than 1 % a week too fast, but not when the person set the pace', ({ ask }) => {
    // 1.6 x 0.4 is 0.64 kg a week, 1 % of 80 kg is 0.8
    const fast = { burn: 1700, maintenance: 1800, trendKgPerWeek: -0.9, kgPerWeek: -0.9 }
    expect(ask(fast, 1000).verdict).toBe('tooFast')
    expect(ask({ ...fast, trendKgPerWeek: -0.7 }, 1000).verdict).toBe('eatMore')
    expect(ask(fast, 1000, { pace: paceOf({ isOwn: true }) }).verdict).toBe('eatMore')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves the calories that the person set where they are, however low', ({ ask }) => {
    const set = { pace: paceOf({ isOwn: true, kcalPerDay: 1400 }), phaseDays: 10 }
    const lost = { trendKgPerWeek: -1.1, kgPerWeek: -1.1 }
    expect(ask(lost, 1400, set)).toMatchObject({ verdict: 'onTrack', energy: 1400, plan: { kcal: 1400 } })
    expect(ask({ ...lost, burn: 1700, maintenance: 1800 }, 1400, set)).toMatchObject({
      verdict: 'onTrack',
      energy: 1400,
    })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('proposeFor, one proposal and one reason', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('the plan is held at the floor, the check-in goes there in steps, and says which of the two it is', ({
    ask,
    short,
  }) => {
    const a = ask(short, 2100)
    expect(a.plan).toMatchObject({ kcal: 1500, limit: 'floor' })
    expect(a).toMatchObject({ energy: 1620, because: 'step', held: 120 }) // 2100 - 0.8 × 600
    expect(ask(short, 1510)).toMatchObject({ energy: 1510, because: 'limit' })
    expect(proposeFor(a.plan, a, MEASURED_MAN, C)).toEqual({ energy: 1620, because: 'step' })
    expect(proposeFor(planEnergy(1800, -0.2, MEASURED_MAN, C), a, MEASURED_MAN, C)).toEqual({
      energy: 1660,
      because: 'step',
    }) // 1800 - 257 + 120
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('the check-in goes to a chosen pace in steps, and says which of the two it is', ({ ask, short }) => {
    const a = ask(short, 2100, { pace: paceOf({ isOwn: true }) })
    expect(a.plan).toMatchObject({ kcal: 1286, limit: null })
    expect(a).toMatchObject({ energy: 1450, because: 'step', held: 164 }) // 2100 - 0.8 × 814
    expect(ask({}, 2090)).toMatchObject({ energy: 2090, because: 'plan' })
    expect(ask({}, 2100)).toMatchObject({ energy: 2100, because: 'keep', verdict: 'onTrack' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('the goal page asks the same question and gets the same answer', ({ ask, short }) => {
    const a = ask(short, 2100, { pace: paceOf({ isOwn: true }) })
    expect(proposeFor(a.plan, a, MEASURED_MAN, C)).toEqual({ energy: 1450, because: 'step' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('losing at another pace keeps the step, and a step never goes under the floor', ({ ask, short }) => {
    const a = ask(short, 2100, { pace: paceOf({ isOwn: true }) }) // 164 held back
    expect(proposeFor(planEnergy(1800, -0.2, MEASURED_MAN, C), a, MEASURED_MAN, C)).toEqual({
      energy: 1710,
      because: 'step',
    }) // 1800 - 257 + 164
    const eatsLess = ask({ burnSd: 300 }, 1700) // half way from 1700 up to 2086
    expect(eatsLess).toMatchObject({ energy: 1890, because: 'step', held: -196 })
    expect(proposeFor(planEnergy(1800, -0.2, MEASURED_MAN, C), eatsLess, MEASURED_MAN, C).energy).toBe(1500) // 1543 - 196 would be 1347
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('another direction gets its plan in full: holding holds, gaining is never a deficit', ({ ask, short }) => {
    // the old target, 2100 or 3400, says nothing about a burn of 3300
    for (const current of [2100, 3400]) {
      const now = ask(
        { burn: 3200, maintenance: 3300, basis: { days: 5, loggedDays: 3, weighIns: 2, waists: 0, meanIntake: 2000 } },
        current,
      )
      expect(now).toMatchObject({ verdict: 'learning', because: 'keep', energy: current })
      expect(proposeFor(planEnergy(3300, 0, MEASURED_MAN, C), now, MEASURED_MAN, C)).toEqual({
        energy: 3300,
        because: 'plan',
      })
      expect(proposeFor(planEnergy(3300, 0.2, MEASURED_MAN, C), now, MEASURED_MAN, C).energy).toBeGreaterThan(3300)
      expect(proposeFor(planEnergy(3300, -0.2, MEASURED_MAN, C), now, MEASURED_MAN, C).energy).toBe(3040) // 3300 - 257, not the old target
    }
    expect(proposeFor(planEnergy(1800, 0, MEASURED_MAN, C), ask(short, 2100), MEASURED_MAN, C)).toEqual({
      energy: 1800,
      because: 'plan',
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('from under the floor back to it in one step, also when it holds the plan', ({ ask, short }) => {
    expect(ask({ ...short, burnSd: 300 }, 1200)).toMatchObject({ verdict: 'eatMore', energy: 1500, because: 'limit' })
    // the plan of 1586 is 386 up, and half of that would be 1390
    expect(ask({ burn: 2000, maintenance: 2100, burnSd: 300 }, 1200)).toMatchObject({
      verdict: 'eatMore',
      energy: 1500,
      because: 'step',
    })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('advise, the notes', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a deficit over 500 kcal, only for people who train', ({ ask }) => {
    expect(ask({}, 2090, { body: { ...MEASURED_MAN, trainingDays: 3 } }).notes).toContain('bigDeficit') // 510
    expect(ask({}, 2110, { body: { ...MEASURED_MAN, trainingDays: 3 } }).notes).not.toContain('bigDeficit') // 490
    expect(ask({}, 2090).notes).not.toContain('bigDeficit')
    expect(
      ask({}, 2090, { body: { ...MEASURED_MAN, trainingDays: 3 }, cfg: { ...C, deficitNote: 0 } }).notes,
    ).not.toContain('bigDeficit')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a log that misses food: 28 days, a settled estimate, and a burn this body cannot have', ({ ask }) => {
    const body = { ...MEASURED_MAN, heightCm: 178 }
    expect(believableBurn(body)).toMatchObject({ usual: 3009, low: 1879 })
    const points = (n: number): ModelResult['points'] =>
      Array.from({ length: n }, () => ({
        date: '',
        scaleKg: 80,
        tissueKg: 80,
        tissueSd: 0.3,
        trendKg: 80,
        trendSd: 0.3,
        waterKg: 0,
        burn: 1800,
        burnSd: 100,
      }))
    const notes = (m: Partial<ModelResult>, more: Partial<Situation> = {}): Advice['notes'] =>
      ask({ burn: 1800, maintenance: 1800, points: points(28), ...m }, 1700, { body, ...more }).notes
    expect(notes({})).toContain('logShort')
    expect(notes({ burn: 1900 })).not.toContain('logShort')
    expect(notes({ points: points(27) })).not.toContain('logShort')
    expect(notes({ burnSd: 210 })).not.toContain('logShort')
    expect(notes({}, { body: { ...body, age: 17 } })).not.toContain('logShort')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('eatsTooLittle, too little left after training', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('men under 25 kcal per kg lean', ({ lean, eats }) => {
    expect(eats(lean, 1670)).toBe(true) // 25 × 63 + 103 = 1678
    expect(eats(lean, 1690)).toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('women under 30, and "other" as they chose', ({ lean, eats }) => {
    const body: Person = { ...lean, measured: { bodyFatPct: 22 } } // 54.6 kg lean: 30 × 54.6 + 103 = 1741
    expect(eats({ ...body, sex: 'female' }, 1730)).toBe(true)
    expect(eats({ ...body, sex: 'female' }, 1750)).toBe(false)
    expect(eats({ ...body, sex: 'other', calcAs: 'female' }, 1730)).toBe(true)
    // 22 % is not lean for a man
    expect(eats({ ...body, sex: 'other', calcAs: 'male' }, 1000)).toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('only with ten logged days, and never for someone with fat to spare', ({ lean, eats }) => {
    expect(eats(lean, 1200, 9)).toBe(false)
    expect(eatsTooLittle(lean, null, C)).toBe(false)
    expect(eats({ ...lean, measured: { bodyFatPct: 20 } }, 1200)).toBe(false)
  })
})
