import { type CheckInInput, checkIns } from '@/contracts/checkIns'
import { days } from '@/contracts/days'
import type { ReadyEnergy } from '@/contracts/energy'
import { type Goal, goals } from '@/contracts/goals'
import type { DayStatus } from '@/domain/dayInfo'
import type { T } from '@/i18n'
import type { Resource } from '@/page/api/dependsOn'
import { invalidate } from '@/page/api/invalidate'
import { ask } from '@/page/api/request'
import { toast } from '@/page/app/toasts'
import { localISO } from '@/page/format/days'
import { errorText } from '@/page/format/errorText'
import { isAnsweredToday } from './nextCheckIn'

export interface CheckinActions {
  accept: () => Promise<boolean>
  skip: () => Promise<boolean>
  hold: (goal: Goal | null) => Promise<boolean>
  markDay: (date: string, status: DayStatus) => Promise<boolean>
}

interface DecisionToMake {
  now?: number
  next: number
  isChange: boolean
  isOpen: boolean
  switchesGoal: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function checkinActions(t: T): CheckinActions {
  const query = { date: localISO() }
  const decide = (body: CheckInInput): Promise<unknown> => ask(checkIns.save, { query, body })
  const attempt = (changed: Resource, work: () => Promise<unknown>, done?: string): Promise<boolean> =>
    attemptChange(t, changed, work, done)

  return {
    accept: () => attempt(checkIns, () => decide({ action: 'accept' }), t('progress.saved')),
    skip: () => attempt(checkIns, () => decide({ action: 'skip' }), t('progress.kept')),
    hold: (goal) => attempt(checkIns, () => holdWeight(decide, query, goal), t('progress.saved')),
    markDay: (date, status) => attempt(days, () => ask(days.save, { params: { date }, body: { status } })),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function attemptChange(
  t: T,
  changed: Resource,
  work: () => Promise<unknown>,
  done: string | undefined,
): Promise<boolean> {
  try {
    await work()
    if (done) toast(done)
    return true
  } catch (error) {
    toast(errorText(error, t), { bad: true })
    return false
  } finally {
    invalidate(changed)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function holdWeight(
  decide: (body: CheckInInput) => Promise<unknown>,
  query: { date: string },
  goal: Goal | null,
): Promise<void> {
  await decide({ action: 'accept' })
  await ask(goals.save, { query, body: { kind: 'maintain', pctPerWeek: 0, targetKg: goal?.targetKg ?? null } })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function decisionOf(energy: ReadyEnergy): DecisionToMake {
  const { verdict } = energy.advice
  const now = energy.current?.energy
  const next = energy.proposed.energy ?? energy.advice.energy
  const isChange = now !== next
  const canAnswer = !isAnsweredToday(energy) && verdict !== 'learning'
  return {
    now,
    next,
    isChange,
    isOpen: canAnswer && (energy.due || isChange),
    switchesGoal: verdict === 'reached' && energy.goal?.kind !== 'maintain',
  }
}
