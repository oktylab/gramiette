import type { ReactElement } from 'react'
import { type Everyday, EVERYDAY } from '@/domain/person'
import type { Draft, SetDraft } from '@/features/setup/draft/draft'
import { useApp } from '@/page/app/useApp'
import { Choices } from './Choices'
import { StepView } from './StepView'

const DAY_PICTURES: Record<Everyday, string> = {
  lying: 'bed',
  sitting: 'desk',
  mixed: 'walk',
  active: 'feet',
  heavy: 'work',
}

export function DayStep({ draft, onPick }: { draft: Draft; onPick: SetDraft }): ReactElement {
  const { t } = useApp()
  return (
    <StepView title={t('setup.ask.day')}>
      <Choices
        label={t('setup.ask.day')}
        options={EVERYDAY.map((value) => ({ value, label: t(`activity.${value}`), picture: DAY_PICTURES[value] }))}
        value={draft.activityFactor === null ? draft.everyday : null}
        onChange={(everyday) => onPick({ everyday, activityFactor: null })}
      />
    </StepView>
  )
}
