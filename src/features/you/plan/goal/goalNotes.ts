import type { ReadyEnergy } from '@/contracts/energy'
import { verdictReason } from '@/features/progress'
import type { App } from '@/page/app/useApp'
import type { GoalPlan } from './goalPlan'

// These say why any target waits; the others are about the goal as saved.
const WAITS = ['learning', 'settling', 'water']

type Words = Pick<App, 't' | 'fmt' | 'user'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What stands under the number, in the words of the check-in: what counts from today when that is not the plan yet, why, and
// where the plan ends.
export function goalNotes(plan: GoalPlan, state: ReadyEnergy, words: Words): string[] {
  const { t } = words
  const { stop } = plan
  const notes = [
    fromToday(plan, words),
    reasonOf(plan, state, words),
    stop && stop.by !== 'underweight' && t(`progress.note.${stop.by}.why`),
  ].filter((note) => typeof note === 'string')
  return [...new Set(notes)]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fromToday({ energy, planned, because }: GoalPlan, { t, fmt }: Words): string | null {
  if (energy === planned.energy) return null
  const now = fmt.energy(energy)
  return because === 'step'
    ? t('progress.step.why', { now, goal: fmt.energy(planned.energy) })
    : t('you.goal.later', { v: fmt.energy(planned.energy) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function reasonOf({ because, plan, reached, saved }: GoalPlan, state: ReadyEnergy, words: Words): string | null {
  const { t, fmt, user } = words
  if (state.break && saved) return null
  switch (because) {
    case 'step':
      return null
    case 'limit':
      return plan.limit && t(`progress.note.${plan.limit}.why`)
    case 'plan':
      return reached ? t('you.goal.reached') : null
    case 'keep': {
      if (!saved && !WAITS.includes(state.advice.verdict)) return null
      const few = state.advice.notes.find((note) => note === 'fewDays' || note === 'fewWeighIns')
      return verdictReason(state, t, fmt, user) ?? (few ? t(`progress.note.${few}.why`) : null)
    }
  }
}
