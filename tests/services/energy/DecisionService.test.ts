import { describe, expect, it } from 'vitest'
import { type CheckIn, checkIns, type CheckInInput } from '@/contracts/checkIns'
import { energy, ReadyEnergy } from '@/contracts/energy'
import { goals } from '@/contracts/goals'
import { type DayTargets, targets } from '@/contracts/targets'
import { addDays } from '@/domain/days'
import { lived, person, TODAY } from '../../builders/pastWeeks'
import { openApp } from '../../support/openApp'

const query = { date: TODAY }

const SET = { energy: 2500, protein: 150, carbohydrate: 280, fat: 80 }

describe('DecisionService', () => {
  const app = openApp()
  const state = async (): Promise<ReadyEnergy> => ReadyEnergy.parse(await app.ask(energy.get, { query }))
  const decide = async (body: CheckInInput): Promise<CheckIn> => (await app.ask(checkIns.save, { query, body })).checkIn
  const history = async (): Promise<CheckIn[]> => (await app.ask(checkIns.list, {})).history
  const targetsNow = (): Promise<DayTargets> => app.ask(targets.get, { query })

  // Two months at 80 kg with as much food as burn, while the goal asks for less.
  async function eatsTooMuch(goal: { targetKg?: number } = {}): Promise<void> {
    await lived(await person(), { days: 60, burn: 2500, deficit: 0 })
    await app.ask(targets.save, { body: { effectiveFrom: addDays(TODAY, -200), targets: SET } })
    const body = { kind: 'lose', pctPerWeek: -0.6, startedOn: addDays(TODAY, -59), ...goal } as const
    await app.ask(goals.save, { query, body })
  }

  it('accepts the proposal: a record of it, and new targets from today', async () => {
    await eatsTooMuch()
    const { proposed, advice, due } = await state()
    expect(advice.verdict).toBe('eatLess')
    expect(due).toBe(true)

    const accepted = await decide({ action: 'accept' })
    expect(accepted).toMatchObject({
      date: TODAY,
      status: 'accepted',
      verdict: 'eatLess',
      modelVersion: 3,
      previous: SET,
      proposed,
      applied: proposed,
    })
    expect(await history()).toEqual([accepted])
    const { base, history: versions } = await targetsNow()
    expect(base).toEqual(proposed)
    expect(versions.at(-1)).toMatchObject({ source: 'checkin', effectiveFrom: TODAY })
    expect(await state()).toMatchObject({ due: false, last: accepted })
  })

  it('takes one decision a day, because each is a step towards the plan', async () => {
    await eatsTooMuch()
    await decide({ action: 'accept' })
    const before = await targetsNow()
    expect(await app.refusal(checkIns.save, { query, body: { action: 'accept' } })).toBe('already_checked_in')
    const edit = { action: 'edit', targets: SET }
    expect(await app.refusal(checkIns.save, { query, body: edit })).toBe('already_checked_in')
    expect(await targetsNow()).toEqual(before)
  })

  it('leaves the targets when skipped, and still takes a decision that day', async () => {
    await eatsTooMuch()
    expect(await decide({ action: 'skip' })).toMatchObject({ status: 'skipped', applied: null })
    expect((await targetsNow()).base).toEqual(SET)

    const accepted = await decide({ action: 'accept' })
    expect(await history()).toEqual([accepted])
  })

  it('applies edited targets over the ones that hold', async () => {
    await eatsTooMuch()
    await app.ask(targets.save, { body: { effectiveFrom: addDays(TODAY, -200), targets: { ...SET, fibre: 41 } } })
    const edited = { energy: 2300, protein: 160, carbohydrate: 230, fat: 75 }
    expect(await decide({ action: 'edit', targets: edited })).toMatchObject({
      status: 'edited',
      applied: { ...edited, fibre: 41 },
    })
    expect((await targetsNow()).base).toEqual({ ...edited, fibre: 41 })
  })

  it('proposes to hold once the goal weight is there', async () => {
    await eatsTooMuch({ targetKg: 85 })
    const { pace, advice, burn } = await state()
    expect(pace).toMatchObject({ reached: true, kgPerWeek: 0 })
    expect(advice.verdict).toBe('reached')
    expect(advice.plan.kcal).toBe(burn.maintenance)
    expect(await decide({ action: 'accept' })).toMatchObject({ verdict: 'reached', status: 'accepted' })
  })

  it('refuses what it cannot decide on', async () => {
    await person()
    expect(await app.refusal(checkIns.save, { query, body: { action: 'accept' } })).toBe('not_ready')
    expect(await app.refusal(checkIns.save, { query, body: { action: 'later' } })).toBe('invalid_input')
    await eatsTooMuch()
    expect(await app.refusal(checkIns.save, { query, body: { action: 'edit' } })).toBe('targets_required')
    expect(await history()).toEqual([])
  })
})
