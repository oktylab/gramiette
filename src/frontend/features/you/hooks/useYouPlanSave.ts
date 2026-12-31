import { useMutation } from '@tanstack/react-query'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { savedGoal } from '@/frontend/features/you/utils/plan/youGoalDraft'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { YouPlanDraft } from './useYouPlanDraft'
import { energyMutations } from '@/frontend/queries/energyMutations'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { noticeUndo } from '@/frontend/services/notices/noticeUndo'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouPlanSave {
  isSaving: boolean
  save: (draft: YouPlanDraft) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useYouPlanSave({ goal: before, current, today: date }: ReadyEnergy): YouPlanSave {
  const { t, user } = useApp()
  const { ownTargets } = user.settings
  const { mutate: putBack } = useMutation(energyMutations.savePlan())
  const { mutate, isPending } = useMutation(energyMutations.savePlan())

  function save({ goal, own, numbers, plan }: YouPlanDraft): void {
    const source = plan.saved && current ? undefined : 'plan'
    const undo =
      before &&
      noticeUndo(t, () => putBack({ date, goal: savedGoal({ goal: before }), own: ownTargets, numbers: current }))
    mutate(
      { date, goal: goal.goal, own, numbers, source },
      { onSuccess: () => noticeToasts.show(t('you.plan.changed'), { action: undo ?? undefined }) },
    )
  }

  return { isSaving: isPending, save }
}
