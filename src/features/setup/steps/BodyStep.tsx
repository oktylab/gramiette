import type { ReactElement } from 'react'
import { HeightField } from '@/components/body/HeightField'
import { WeightField } from '@/components/body/WeightField'
import { NumberField, Segmented } from '@/components/ui'
import type { Sex } from '@/domain/person'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import type { BodyField, Draft, Problem, SetDraft } from '@/features/setup/draft/draft'
import { FactLine } from './FactLine'
import { rangeText } from './rangeText'
import { StepView } from './StepView'

interface BodyStepProps {
  draft: Draft
  set: SetDraft
  problem: Problem | null
}

// The four facts the formula cannot do without, and the units.
export function BodyStep({ draft, set, problem }: BodyStepProps): ReactElement {
  const { t, user } = useApp()
  const changePrefs = usePrefs()
  const error = (field: BodyField): string | undefined => {
    if (problem?.field !== field) return undefined
    if (problem.empty || field === 'sex') return t('setup.missing.error')
    return t('setup.range.error', rangeText(field, user.unitSystem === 'imperial'))
  }
  const sexes: Sex[] = ['male', 'female', 'other']
  return (
    <StepView title={t('setup.body')}>
      <FactLine field="sex" label={t('setup.sex')} error={error('sex')} isWide isEmpty={!draft.sex}>
        <Segmented<Sex | ''>
          label={t('setup.sex')}
          value={draft.sex ?? ''}
          onChange={(sex) => sex && set({ sex })}
          options={sexes.map((value) => ({ value, label: t(`setup.sex.${value}`) }))}
        />
      </FactLine>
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
      <FactLine field="birthYear" label={t('setup.birthYear')} error={error('birthYear')}>
        <NumberField
          label={t('setup.birthYear')}
          placeholder=""
          value={draft.birthYear}
          onChange={(birthYear) => set({ birthYear })}
        />
      </FactLine>
      <Segmented
        label={t('setup.units')}
        value={user.unitSystem}
        onChange={(unitSystem) => void changePrefs({ unitSystem })}
        options={[
          { value: 'metric', label: t('setup.units.metric') },
          { value: 'imperial', label: t('setup.units.imperial') },
        ]}
      />
      <FactLine field="heightCm" label={t('setup.height')} error={error('heightCm')}>
        <HeightField label={t('setup.height')} cm={draft.heightCm} onChange={(heightCm) => set({ heightCm })} />
      </FactLine>
      <FactLine field="weightKg" label={t('setup.weight')} error={error('weightKg')}>
        <WeightField label={t('setup.weight')} kg={draft.weightKg} onChange={(weightKg) => set({ weightKg })} />
      </FactLine>
    </StepView>
  )
}
