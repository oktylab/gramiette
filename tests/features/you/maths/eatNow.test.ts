import { describe, expect, it as base } from 'vitest'
import type { ReadyEnergy } from '@/contracts/energy'
import { eatNow } from '@/features/you/maths/eatNow'
import { checkInOf, energyOf } from '../../../plugins/builders/energy'

/** `now(advice, more)`: where the sum of somebody ends who eats 1900 and whose plan is 1500, half sure of the burn */
const it = base.extend(
  'now',
  () =>
    (advice: Partial<ReadyEnergy['advice']>, more: Partial<ReadyEnergy> = {}): ReturnType<typeof eatNow> => {
      const usual = energyOf().advice
      const plan = { ...usual.plan, kcal: 1500, target: 1500 }
      return eatNow(energyOf({ ...more, advice: { ...usual, trust: 0.5, plan, ...advice } }))
    },
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('eatNow, where the sum ends', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the plan once the target is there, in tens', ({ now }) => {
    expect(now({ energy: 1500 })).toEqual({ kcal: 1500, held: null, from: null })
    const plan = { ...energyOf().advice.plan, kcal: 1494.6, target: 1490 }
    expect(now({ energy: 1490, plan }).held).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a step on the way there', ({ now }) => {
    // 1900 + 0.5 x (1500 - 1900) = 1700
    expect(now({ energy: 1700 })).toEqual({ kcal: 1700, held: { by: 'step', kcal: 200 }, from: 1900 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the target of now while nothing changes', ({ now }) => {
    expect(now({ energy: 1900 })).toEqual({ kcal: 1900, held: { by: 'keep', kcal: 400 }, from: null })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays what was answered for the rest of the day', ({ now }) => {
    const targets = { protein: 110, carbohydrate: 170, fat: 65 }
    const last = checkInOf({ previous: { ...targets, energy: 1900 }, applied: { ...targets, energy: 1700 } })
    const taken = { last, current: { ...targets, energy: 1700 } }
    expect(now({ energy: 1600 }, taken)).toEqual({ kcal: 1700, held: { by: 'step', kcal: 200 }, from: 1900 })
    const kept = checkInOf({ status: 'skipped' })
    expect(now({ energy: 1700 }, { last: kept })).toMatchObject({ kcal: 1900, held: { by: 'keep' } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is what holds the weight during a pause', ({ now }) => {
    const more = { break: { from: '2026-12-20', until: '2027-01-02' }, current: { energy: 2150 } }
    expect(now({ energy: 1700 }, more)).toEqual({ kcal: 2150, held: { by: 'pause', kcal: 650 }, from: null })
  })
})
