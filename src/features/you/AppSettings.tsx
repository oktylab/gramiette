import { type ReactElement, useState } from 'react'
import { Row, Section } from '@/components/ui'
import { isLocale, LOCALE_NAMES } from '@/i18n/locales'
import { useApp } from '@/page/app/useApp'
import { relDay } from '@/page/format/days'
import { lastBackup } from '@/page/native/files/backup'

export function AppSettings(): ReactElement {
  const { t, fmt, user } = useApp()
  const [backup] = useState(lastBackup)
  return (
    <Section title={t('you.app')}>
      <Row
        icon="gear"
        title={t('you.general')}
        value={isLocale(user.locale) ? LOCALE_NAMES[user.locale] : user.locale}
        chevron
        href="/settings/general"
      />
      <Row icon="apple" title={t('you.food')} chevron href="/settings/food" />
      <Row icon="run" title={t('you.activity')} chevron href="/settings/activity" />
      <Row icon="books" title={t('you.library')} chevron href="/library" />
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
