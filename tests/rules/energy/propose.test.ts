import { describe, expect } from 'vitest'
import { DEFAULT_ENERGY_CONFIG as C } from '@/config/settings/energy'
import { planEnergy } from '@/rules/energy/plan'
import { proposeFor } from '@/rules/energy/propose'
import { MEASURED_MAN } from '../../plugins/builders/bodies'
import { paceOf } from '../../plugins/builders/energy'
import { it } from '../../plugins/it/advice'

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
