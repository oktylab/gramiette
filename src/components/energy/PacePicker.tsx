import type { ReactElement } from 'react'
import { SegRow } from '@/components/ui'
import { PACE_CHOICES, type PaceChoice } from '@/domain/goals'
import { useApp } from '@/page/app/useApp'
import { choiceOf } from '@/rules/energy/plan/ownPace'
import { PaceFields, type PaceFieldsProps } from './PaceFields'

interface PacePickerProps extends PaceFieldsProps {
  onChoose: (pace: PaceChoice) => void
  isShort?: boolean
}

export function PacePicker({ onChoose, isShort = false, ...fields }: PacePickerProps): ReactElement {
  const { t } = useApp()
  return (
    <>
      <SegRow
        id="pace"
        title={t('goal.pace')}
        value={choiceOf(fields.goal)}
        options={PACE_CHOICES.map((value) => ({ value, label: t(`goal.pace.${value}`) }))}
        onChange={onChoose}
        canRepeat
      />
      {(!isShort || choiceOf(fields.goal) === 'custom') && <PaceFields {...fields} />}
    </>
  )
}
