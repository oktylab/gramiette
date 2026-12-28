import { breaks } from '@/contracts/breaks'
import { type CheckInInput, checkIns } from '@/contracts/checkIns'
import { days } from '@/contracts/days'
import { type Goal, goals } from '@/contracts/goals'
import type { DayStatus } from '@/domain/dayInfo'
import type { T } from '@/i18n'
import { ask, invalidate } from '@/page/api/ask'
import type { Resource } from '@/page/api/dependsOn'
import { toast } from '@/page/app/toasts'
import { localISO } from '@/page/format/days'
import { errorText } from '@/page/format/errorText'

export type CheckInTargets = NonNullable<CheckInInput['targets']>

// Each says whether it went through; a failure is told at the bottom.
export interface CheckinActions {
  accept: () => Promise<boolean>
  skip: () => Promise<boolean>
  edit: (targets: CheckInTargets) => Promise<boolean>
  /** the goal is reached: from now on it is to stay there */
  hold: (goal: Goal | null) => Promise<boolean>
  pause: (length: number) => Promise<boolean>
  endPause: () => Promise<boolean>
  markDay: (date: string, status: DayStatus) => Promise<boolean>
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
    edit: (targets) => attempt(checkIns, () => decide({ action: 'edit', targets }), t('progress.saved')),
    hold: (goal) => attempt(checkIns, () => holdWeight(decide, query, goal), t('progress.saved')),
    pause: (length) => attempt(breaks, () => ask(breaks.start, { query, body: { days: length } })),
    endPause: () => attempt(breaks, () => ask(breaks.end, { query })),
    markDay: (date, status) => attempt(days, () => ask(days.save, { params: { date }, body: { status } })),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Asked again even after a failure: another check-in may have been made since, or half of this one went through.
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
// The new calories first, then the goal that keeps them.
async function holdWeight(
  decide: (body: CheckInInput) => Promise<unknown>,
  query: { date: string },
  goal: Goal | null,
): Promise<void> {
  await decide({ action: 'accept' })
  await ask(goals.save, { query, body: { kind: 'maintain', pctPerWeek: 0, targetKg: goal?.targetKg ?? null } })
}
