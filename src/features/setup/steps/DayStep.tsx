import type { ReactElement } from 'react'
import { EVERYDAY } from '@/domain/person'
import type { Draft, SetDraft } from '@/features/setup/draft/draft'
import { useApp } from '@/page/app/useApp'
import { Choices } from './Choices'
import { PICTURES } from './DayStep.const'
import { StepView } from './StepView'

export function DayStep({ draft, onPick }: { draft: Draft; onPick: SetDraft }): ReactElement {
  const { t } = useApp()
  return (
    <StepView title={t('setup.ask.day')}>
      <Choices
        label={t('setup.ask.day')}
        options={EVERYDAY.map((value) => ({ value, label: t(`activity.${value}`), picture: PICTURES[value] }))}
        value={draft.activityFactor === null ? draft.everyday : null}
        onChange={(everyday) => onPick({ everyday, activityFactor: null })}
      />
    </StepView>
  )
}
