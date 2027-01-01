import type { ReactElement } from 'react'
import { UiChoice } from '@/frontend/components/ui'
import { APP } from '@/shared/config/system/app'
import { LOOK_LANGUAGES } from '@/frontend/config/look/lookLanguages'
import { useApp } from '@/frontend/hooks/app/useApp'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'
import { useProfileChange } from '@/frontend/hooks/useProfileChange'
import { SetupTray } from './SetupTray'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupWelcomeStepProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SetupWelcomeStep(_props: SetupWelcomeStepProps): ReactElement {
  const { t, user } = useApp()
  const { mutate: change } = useProfileChange()
  return (
    <div className="grid h-full content-center justify-items-center text-center *:last:w-[min(100%,260px)]">
      <SetupTray />
      <h1 className="mt-22 text-48 leading-1 font-780 tracking-50">{APP.name}</h1>
      <p className="mt-12 mb-30 text-19 text-label-2">{t('setup.hi')}</p>
      <UiChoice
        label={t('setup.language')}
        options={uiChoices(
          LOOK_LANGUAGES.map(({ id, name }) => ({ value: id, label: name })),
          LOOK_LANGUAGES.find(({ id }) => id === user.locale)?.id ?? 'en',
          (locale) => change({ locale }),
        )}
      />
    </div>
  )
}
