import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import type { YouNow } from '@/frontend/features/you/schemas/youSettings'
import { verdictReason } from '@/frontend/utils/energy/energyVerdict'
import type { YouGoalPlan } from './youGoalPlan'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function youPlanNotes(plan: YouGoalPlan, state: ReadyEnergy, words: YouNow): string[] {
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
function fromToday({ energy, planned, because }: YouGoalPlan, { t, fmt }: YouNow): string | null {
  if (energy === planned.energy) return null
  const now = fmt.energy(energy)
  return because === 'step'
    ? t('progress.step.why', { now, goal: fmt.energy(planned.energy) })
    : t('you.goal.later', { v: fmt.energy(planned.energy) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function reasonOf({ because, plan, reached, saved }: YouGoalPlan, state: ReadyEnergy, words: YouNow): string | null {
  const { t, fmt, user } = words
  switch (because) {
    case 'step':
      return null
    case 'limit':
      return plan.limit && t(`progress.note.${plan.limit}.why`)
    case 'plan':
      return reached ? t('you.goal.reached') : null
    case 'keep': {
      if (!saved && !['learning', 'settling', 'water'].includes(state.advice.verdict)) return null
      const few = state.advice.notes.find((note) => note === 'fewDays' || note === 'fewWeighIns')
      return verdictReason(state, t, fmt, user) ?? (few ? t(`progress.note.${few}.why`) : null)
    }
  }
}
