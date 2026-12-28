import type { ReactElement } from 'react'
import { Section, Segmented } from '@/components/ui'
import { PACE_CHOICES, type PaceChoice } from '@/domain/goals'
import { useApp } from '@/page/app/useApp'
import { choiceOf } from '@/rules/energy/ownPace'
import { PaceFields, type PaceFieldsProps } from './PaceFields'

interface PacePickerProps extends PaceFieldsProps {
  onChoose: (pace: PaceChoice) => void
}

// Three paces that fill the fields in, and the fields themselves: to change one is a pace of one's own. A tap on the pace
// that is lit fills them in again, and lets go of the limits that hold an older goal.
export function PacePicker({ onChoose, ...fields }: PacePickerProps): ReactElement {
  const { t } = useApp()
  return (
    <Section title={t('goal.pace')}>
      <div className="pace-picks">
        <Segmented
          label={t('goal.pace')}
          value={choiceOf(fields.goal)}
          options={PACE_CHOICES.map((value) => ({ value, label: t(`goal.pace.${value}`) }))}
          onChange={onChoose}
          canRepeat
        />
      </div>
      <PaceFields {...fields} />
    </Section>
  )
}
