import { describe, expect } from 'vitest'
import type { Person } from '@/shared/calculations/energy/person'
import type { Situation } from '@/backend/utils/energy/advice'
import { MEASURED_MAN } from '../../../plugins/builders/bodies'
import { paceOf } from '../../../plugins/builders/energy'
import { it } from '../../../plugins/it/advice'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('advise, the verdict', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays when the plan works', ({ ask }) =>
    expect(ask({}, 2100)).toMatchObject({ verdict: 'onTrack', energy: 2100, plan: { kcal: 2086 } }))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks for no small change while the scale moves as planned', ({ ask }) => {
    expect(ask({ trendKgPerWeek: -0.35 }, 2170)).toMatchObject({ verdict: 'onTrack', energy: 2170 })
    expect(ask({ trendKgPerWeek: -0.2 }, 2170).verdict).toBe('eatLess')
    expect(ask({ trendKgPerWeek: -0.35 }, 2300).verdict).toBe('eatLess')
  })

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
    expect(ask({ burnSd: 60 }, 2400)).toMatchObject({ verdict: 'eatLess', energy: 2100 })
    expect(ask({ burnSd: 250 }, 2400)).toMatchObject({ verdict: 'eatLess', energy: 2210 })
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
    expect(ask({ kgPerWeek: -0.9, trendKgPerWeek: -0.9 }, 1700, { phaseDays: 10 }).verdict).toBe('tooFast')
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
    const older: Partial<Situation> = { pace: paceOf({ kgPerWeek: -0.6 }) }
    const lost = {
      burn: 1700,
      maintenance: 1800,
      scaleKgPerWeek: -0.2,
      trendKgPerWeek: -0.2,
      kgPerWeek: -0.4,
      hiddenSure: true,
    }
    expect(ask(lost, 1500, older)).toMatchObject({ verdict: 'onTrack', plan: { limit: 'floor' } })
    expect(ask({ ...lost, scaleKgPerWeek: -0.1 }, 1500, older).verdict).toBe('water')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('calls more than 1 % a week too fast when a limit allows less, however fast the goal was meant to be', ({
    ask,
  }) => {
    const older: Partial<Situation> = { pace: paceOf({ kgPerWeek: -0.6 }) }
    const fast = { burn: 1700, maintenance: 1800, trendKgPerWeek: -0.9, kgPerWeek: -0.9 }
    expect(ask(fast, 1400, older).verdict).toBe('tooFast')
    expect(ask({ ...fast, trendKgPerWeek: -0.7 }, 1400, older).verdict).toBe('eatMore')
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
    expect(ask({ ...lost, scaleKgPerWeek: -0.3 }, 800, held).verdict).toBe('water')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('calls more than 1 % a week too fast, but not when the person set the pace', ({ ask }) => {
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
