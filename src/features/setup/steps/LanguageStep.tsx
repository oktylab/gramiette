import type { ReactElement } from 'react'
import { Mark } from '@/components/shell/Mark'
import { APP } from '@/config/app'
import { LOCALES } from '@/i18n'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { Choices } from './Choices'
import { StepView } from './StepView'
import { MARK_PX } from './LanguageStep.const'

export function LanguageStep(): ReactElement {
  const { t, user } = useApp()
  const changePrefs = usePrefs()
  return (
    <StepView title={APP.name} mark={<Mark size={MARK_PX} />}>
      <Choices
        label={t('setup.language')}
        options={LOCALES.map(({ id, name }) => ({ value: id, label: name }))}
        value={LOCALES.find(({ id }) => id === user.locale)?.id ?? 'en'}
        onChange={(locale) => void changePrefs({ locale })}
      />
    </StepView>
  )
}
