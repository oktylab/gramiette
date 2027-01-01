import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { goBack } from '@/frontend/services/navigation/navigationGoBack'
import { navigationPageHistory } from '@/frontend/services/navigation/NavigationPageHistory'
import { setupSaveSetup } from '@/frontend/features/setup/services/setupSaveSetup'
import { type SetupAnswers, useSetupDraft } from './useSetupDraft'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'
import { useProfileChange } from '@/frontend/hooks/useProfileChange'
import { energyQueries } from '@/frontend/queries/energyQueries'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Setup extends SetupAnswers {
  isBusy: boolean
  leave: () => void
  finish: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useSetup(isAgain: boolean): Setup {
  const router = useRouter()
  const { mutate: change, isPending: isChanging } = useProfileChange({ keepsTarget: true })
  const client = useQueryClient()
  function goToday(): void {
    const target = { ...energyQueries.targets(clockCalendar.localISO()), staleTime: 0 }
    void client
      .fetchQuery(target)
      .catch(() => null)
      .then(() => router.replace('/'))
  }
  const answers = useSetupDraft()

  function leave(): void {
    if (isAgain) return navigationPageHistory.canGoBack() ? goBack() : router.replace('/you')
    change({ settings: { onboarded: true } }, { onSuccess: goToday })
  }

  const { mutate: save, isPending: isSaving } = useMutation({
    mutationFn: setupSaveSetup,
    meta: { invalidates: [...QUERY_OUTDATES.readings, ...QUERY_OUTDATES.goals, ...QUERY_OUTDATES.profile] },
    onSuccess: (_answer, { draft }) => {
      const { sex, calcAs, birthYear, heightCm, everyday, trainingDays, activityFactor } = draft
      const facts = { sex, calcAs: sex === 'other' ? calcAs : null, birthYear, everyday, trainingDays, activityFactor }
      const height = heightCm === null ? null : Math.round(heightCm)
      change({ ...facts, heightCm: height, settings: { onboarded: true } }, { onSuccess: goToday })
    },
  })

  function finish(): void {
    if (answers.result && answers.draft.heightCm) save(answers)
  }

  return { ...answers, isBusy: isSaving || isChanging, leave, finish }
}
