import { describe, expect, it } from 'vitest'
import { type Goal, type GoalInput, goals } from '@/contracts/goals'
import { NO_OWN_PACE } from '@/domain/goals'
import { openApp } from '../../support/openApp'

const query = { date: '2026-12-07' }
const LOSING = { kind: 'lose', pctPerWeek: -0.5, targetKg: 70 } as const
const SPRING = '2027-04-01'

describe('a pace of the person', () => {
  const app = openApp()
  const save = async (more: Partial<GoalInput>): Promise<Goal> =>
    (await app.ask(goals.save, { query, body: { ...LOSING, ...more } })).current

  it('is a weight a week, a day to be there or an energy, and the last one counts', async () => {
    expect(await save({ kgPerWeek: -0.4 })).toMatchObject({ ...NO_OWN_PACE, kgPerWeek: -0.4 })
    expect(await save({ kgPerWeek: -0.7, reachOn: SPRING })).toMatchObject({
      kgPerWeek: -0.7,
      reachOn: SPRING,
      kcalPerDay: null,
    })
    expect(await save({ kcalPerDay: 1750 })).toMatchObject({ ...NO_OWN_PACE, kcalPerDay: 1750 })
    expect(await save({ pace: 'easy', pctPerWeek: -0.25 })).toMatchObject({ ...NO_OWN_PACE, pace: 'easy' })
    expect(await save({})).toMatchObject({ ...NO_OWN_PACE, pace: null })
  })

  it.each([
    [{ kgPerWeek: 0.4 }, 'it goes up in a goal that goes down'],
    [{ kgPerWeek: -0.4, kcalPerDay: 1750 }, 'it is two at once'],
    [{ kcalPerDay: 799 }, 'it is less than anybody should eat'],
    [{ reachOn: SPRING }, 'a day alone says no pace'],
    [{ reachOn: SPRING, kgPerWeek: -0.4, targetKg: null }, 'there is nothing to reach on that day'],
    [{ pace: 'slow' }, 'nobody knows that word'],
  ])('is refused as %j: %s', async (more, _why) => {
    expect(await app.refusal(goals.save, { query, body: { ...LOSING, ...more } })).toBe('invalid_input')
  })
})
