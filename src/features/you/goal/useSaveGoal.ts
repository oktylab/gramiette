import { goals } from '@/contracts/goals'
import type { ReadyEnergy } from '@/contracts/energy'
import { targets } from '@/contracts/targets'
import type { MacroTargets, TargetSource } from '@/domain/targets'
import { ask } from '@/page/api/ask'
import { useChange } from '@/page/api/useChange'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import { type GoalDraft, savedGoal } from './goalDraft'

interface SaveGoal {
  saving: boolean
  save: (goal: GoalDraft, dayTargets: MacroTargets) => Promise<void>
}

// The goal and what it comes to a day, one after the other; the first goal has nothing to go back to.
export function useSaveGoal({ goal: before, current, today }: ReadyEnergy): SaveGoal {
  const { t } = useApp()
  const change = useChange()
  const { saving, save } = useSave()

  async function put(goal: GoalDraft, dayTargets: MacroTargets | null, source?: TargetSource): Promise<void> {
    await ask(goals.save, { query: { date: today }, body: goal })
    if (dayTargets) await ask(targets.save, { body: { effectiveFrom: today, targets: dayTargets, source } })
  }

  return {
    saving,
    save: (goal, dayTargets) =>
      save(async () => {
        await change({
          changed: goals,
          work: () => put(goal, dayTargets, 'plan'),
          done: t('you.goal.changed'),
          undo: before ? () => put(savedGoal({ goal: before }), current) : undefined,
        })
      }),
  }
}
