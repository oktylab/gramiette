import type { ReactElement } from 'react'
import { UiSection } from '@/frontend/components/ui'
import { accentId } from '@/frontend/services/look/lookAppearance'
import { LOOK_LANGUAGES } from '@/frontend/config/look/lookLanguages'
import { YouPageRow } from './YouPageRow'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouAppSectionProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouAppSection(_props: YouAppSectionProps): ReactElement {
  const { t, user } = useApp()
  const { settings, locale } = user
  const reminders = [settings.waterReminders, settings.weighInReminder].filter(({ enabled }) => enabled).length
  return (
    <UiSection>
      <YouPageRow page="look" value={t(`you.accent.${accentId(settings.accent)}`)} />
      <YouPageRow page="general" value={LOOK_LANGUAGES.find(({ id }) => id === locale)?.name ?? locale} />
      <YouPageRow page="meals" value={settings.mealSlots.length} />
      <YouPageRow page="notifications" value={reminders ? t('you.remind.count', { n: reminders }) : t('you.off')} />
      <YouPageRow page="food" />
      <YouPageRow page="data" />
    </UiSection>
  )
}
