import { goals } from '@/contracts/goals'
import type { ReadyEnergy } from '@/contracts/energy'
import { targets, type TargetsInput } from '@/contracts/targets'
import type { MacroTargets, OwnTargets } from '@/domain/targets'
import { ask } from '@/page/api/ask'
import { useChange } from '@/page/api/useChange'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { type GoalDraft, savedGoal } from './goal/goalDraft'
import type { PlanDraft } from './usePlanDraft'

interface SavePlan {
  saving: boolean
  save: (draft: PlanDraft) => Promise<void>
}

// The goal, what was typed and what they come to a day, one after the other; the first goal has nothing to go back to.
export function useSavePlan({ goal: before, current, today }: ReadyEnergy): SavePlan {
  const { t, user } = useApp()
  const change = useChange()
  const savePrefs = usePrefs()
  const { saving, save } = useSave()
  const { ownTargets } = user.settings

  async function put(
    goal: GoalDraft,
    own: OwnTargets,
    numbers: MacroTargets | null,
    source?: TargetsInput['source'],
  ): Promise<void> {
    await ask(goals.save, { query: { date: today }, body: goal })
    await savePrefs({ settings: { ownTargets: own } })
    if (numbers) await ask(targets.save, { body: { effectiveFrom: today, targets: numbers, source } })
  }

  return {
    saving,
    save: ({ goal, own, numbers, plan }) =>
      save(async () => {
        await change({
          changed: goals,
          // the calories of today stay what they were, the app's or typed
          work: () => put(goal.goal, own, numbers, plan.saved && current ? undefined : 'plan'),
          done: t('you.plan.changed'),
          undo: before ? () => put(savedGoal({ goal: before }), ownTargets, current) : undefined,
        })
      }),
  }
}
