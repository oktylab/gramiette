import { useMutation } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiSheetFoot, UiButton } from '@/frontend/components/ui'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { useApp } from '@/frontend/hooks/app/useApp'
import { progressDecision } from '@/frontend/features/progress/utils/checkin/progressDecision'
import { ProgressLearningFoot } from './ProgressLearningFoot'
import { energyMutations } from '@/frontend/queries/energyMutations'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressCheckinFootProps {
  energy: ReadyEnergy
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressCheckinFoot({ energy, onClose }: ProgressCheckinFootProps): ReactElement | null {
  const { t, fmt } = useApp()
  const { mutate: answer, isPending } = useMutation({
    ...energyMutations.answerCheckIn(),
    onSuccess: (_answer, { action }) => {
      noticeToasts.show(t(action === 'skip' ? 'progress.kept' : 'progress.saved'))
      onClose()
    },
  })
  const { now, next, isChange, isOpen, switchesGoal } = progressDecision(energy)
  const { verdict } = energy.advice

  const firstLabel = (): string => {
    if (switchesGoal) return t('progress.do.hold')
    if (isChange) return t('progress.do.use', { v: fmt.energyNum(next) })
    if (verdict === 'settling' || verdict === 'water') return t('progress.do.goOn')
    return t('progress.do.keep', { v: fmt.energyNum(next) })
  }

  if (verdict === 'learning') return <ProgressLearningFoot energy={energy} onClose={onClose} />
  if (!isOpen) return null
  return (
    <UiSheetFoot
      label={firstLabel()}
      isOff={isPending}
      onGo={() => answer({ action: 'accept', holds: switchesGoal ? energy.goal : undefined })}
    >
      {isChange && now !== undefined && (
        <UiButton isOff={isPending} onClick={() => answer({ action: 'skip' })}>
          {t('progress.do.keep', { v: fmt.energyNum(now) })}
        </UiButton>
      )}
    </UiSheetFoot>
  )
}
