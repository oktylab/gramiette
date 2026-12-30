import type { ReactElement } from 'react'
import { Row, Section } from '@/components/ui'
import { APP } from '@/config/app'
import { sources } from '@/contracts/sources'
import { useData } from '@/page/api/useData'
import { useApp } from '@/page/app/useApp'
import { MAP, PARTS, SOURCE } from './LicencesPage.const'

export function LicencesPage(): ReactElement {
  const { t } = useApp()
  const { sources: tables } = useData(sources.list, {})
  return (
    <>
      <Section title={t('you.licences.food')}>
        {tables.map(({ id, name, license }) => (
          <Row key={id} title={name} subtitle={license.name} chevron href={license.url} />
        ))}
      </Section>
      <Section title={t('you.licences.map')}>
        {MAP.map(({ key, licence, href }) => (
          <Row key={key} title={t(key)} value={licence} chevron href={href} />
        ))}
      </Section>
      <Section title={t('you.licences.app')}>
        <Row title={APP.name} value="AGPL-3.0" chevron href={SOURCE} />
        {PARTS.map(({ key, licence, href }) => (
          <Row key={key} title={t(key)} value={licence} chevron href={href} />
        ))}
      </Section>
    </>
  )
}
