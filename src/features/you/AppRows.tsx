import { type ReactElement, useState } from 'react'
import { Row, Section } from '@/components/ui'
import { accentId } from '@/config/accent'
import { isLocale, LOCALE_NAMES } from '@/i18n/locales'
import { useApp } from '@/page/app/useApp'
import { relDay } from '@/page/format/days'
import { lastBackup } from '@/page/native/files/backup'
import { remindersOn } from './reminders/remindersOn'

// How the app behaves.
export function AppRows(): ReactElement {
  const { t, fmt, user } = useApp()
  const [backup] = useState(lastBackup)
  const reminders = remindersOn(user.settings)
  return (
    <Section>
      <Row
        icon="sun"
        title={t('you.look')}
        value={t(`you.accent.${accentId(user.settings.accent)}`)}
        chevron
        href="/settings/look"
      />
      <Row
        icon="gear"
        title={t('you.general')}
        value={isLocale(user.locale) ? LOCALE_NAMES[user.locale] : user.locale}
        chevron
        href="/settings/general"
      />
      <Row
        icon="utensils"
        title={t('you.meals')}
        value={user.settings.mealSlots.length}
        chevron
        href="/settings/meals"
      />
      <Row
        icon="bell"
        title={t('you.remind')}
        value={reminders ? t('you.remind.count', { n: reminders }) : t('you.off')}
        chevron
        href="/settings/notifications"
      />
      <Row icon="magnifier" title={t('you.food')} chevron href="/settings/food" />
      <Row
        icon="database"
        title={t('you.data')}
        value={backup ? relDay(backup, t, fmt.date) : t('you.backup.never')}
        chevron
        href="/settings/data"
      />
    </Section>
  )
}
