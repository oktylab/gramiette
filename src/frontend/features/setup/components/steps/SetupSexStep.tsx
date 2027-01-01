import type { ReactElement } from 'react'
import { UiChoice } from '@/frontend/components/ui'
import { SETUP_SEX_PICTURES } from '@/frontend/features/setup/config/setup'
import type { SetupChange, SetupDraft } from '@/frontend/features/setup/schemas/setupDraft'
import { useApp } from '@/frontend/hooks/app/useApp'
import { SetupChoices } from './SetupChoices'
import { SetupStepView } from './SetupStepView'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupSexStepProps {
  draft: SetupDraft
  onChange: SetupChange
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SetupSexStep({ draft, onChange }: SetupSexStepProps): ReactElement {
  const { t } = useApp()
  return (
    <SetupStepView title={t('setup.ask.sex')}>
      <SetupChoices
        label={t('setup.ask.sex')}
        options={(['female', 'male', 'other'] as const).map((value) => ({
          value,
          label: t(`setup.sex.${value}`),
          picture: SETUP_SEX_PICTURES[value],
        }))}
        value={draft.sex}
        onChange={(sex) => onChange({ sex })}
      />
      {draft.sex === 'other' && (
        <div className="grid min-h-68 items-center gap-x-14 gap-y-10 pt-14 pb-16 text-17 font-550 tracking-12 short:min-h-56">
          <span className="min-w-0">{t('setup.calcAs')}</span>
          <UiChoice
            label={t('setup.calcAs')}
            options={uiChoices(
              [
                { value: 'avg', label: t('setup.calcAs.avg') },
                { value: 'male', label: t('setup.sex.male') },
                { value: 'female', label: t('setup.sex.female') },
              ],
              draft.calcAs ?? 'avg',
              (formula) => onChange({ calcAs: formula === 'avg' ? null : formula }),
            )}
          />
        </div>
      )}
    </SetupStepView>
  )
}
