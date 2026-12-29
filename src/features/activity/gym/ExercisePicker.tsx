import type { ReactElement } from 'react'
import { Sheet } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { ExerciseList, type ExerciseListProps } from './ExerciseList'

interface ExercisePickerProps extends ExerciseListProps {
  open: boolean
  onClose: () => void
}

export function ExercisePicker({ open, onClose, ...list }: ExercisePickerProps): ReactElement {
  const { t } = useApp()
  return (
    <Sheet open={open} onClose={onClose} title={t('act.gym.exercises')} full>
      <ExerciseList {...list} />
    </Sheet>
  )
}
