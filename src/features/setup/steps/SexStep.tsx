import type { ReactElement } from 'react'
import { Segmented } from '@/components/ui'
import type { Sex } from '@/domain/person'
import type { Draft, SetDraft } from '@/features/setup/draft/draft'
import { useApp } from '@/page/app/useApp'
import { Choices } from './Choices'
import { FactLine } from './FactLine'
import { StepView } from './StepView'

const SEXES: Sex[] = ['female', 'male', 'other']

interface SexStepProps {
  draft: Draft
  set: SetDraft
  onPick: SetDraft
}

export function SexStep({ draft, set, onPick }: SexStepProps): ReactElement {
  const { t } = useApp()
  return (
    <StepView title={t('setup.ask.sex')}>
      <Choices
        label={t('setup.ask.sex')}
        options={SEXES.map((value) => ({ value, label: t(`setup.sex.${value}`) }))}
        value={draft.sex}
        onChange={(sex) => (sex === 'other' ? set({ sex }) : onPick({ sex }))}
      />
      {draft.sex === 'other' && (
        <FactLine label={t('setup.calcAs')} isWide>
          <Segmented
            label={t('setup.calcAs')}
            value={draft.calcAs ?? 'avg'}
            onChange={(formula) => set({ calcAs: formula === 'avg' ? null : formula })}
            options={[
              { value: 'avg', label: t('setup.calcAs.avg') },
              { value: 'male', label: t('setup.sex.male') },
              { value: 'female', label: t('setup.sex.female') },
            ]}
          />
        </FactLine>
      )}
    </StepView>
  )
}
