import type { ReactElement } from 'react'
import { Row, Section } from '@/components/ui'
import { APP } from '@/config/app'
import { sources } from '@/contracts/sources'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'

const SOURCE = 'https://github.com/oktylab/portion'

// Work of others inside the app, with the licence each asks to be named by.
const PARTS = [
  { key: 'you.licences.icons', licence: 'MIT', href: 'https://github.com/phosphor-icons/core' },
  { key: 'you.licences.lucide', licence: 'ISC', href: 'https://github.com/lucide-icons/lucide' },
  { key: 'you.licences.tabler', licence: 'MIT', href: 'https://github.com/tabler/tabler-icons' },
  { key: 'you.licences.flags', licence: 'MIT', href: 'https://gitlab.com/catamphetamine/country-flag-icons' },
  { key: 'you.licences.font', licence: 'OFL 1.1', href: 'https://github.com/marcologous/hanken-grotesk' },
] as const

const MAP = [
  { key: 'you.licences.osm', licence: 'ODbL 1.0', href: 'https://www.openstreetmap.org/copyright' },
  { key: 'you.licences.tiles', licence: 'CC BY 4.0', href: 'https://openmaptiles.org/' },
  { key: 'you.licences.hills', licence: null, href: 'https://mapterhorn.com/attribution' },
  { key: 'you.licences.maplibre', licence: 'BSD-3', href: 'https://github.com/maplibre/maplibre-gl-js' },
] as const

export function LicencesPage(): ReactElement {
  const { t } = useApp()
  const { data } = useAnswer(sources.list, {})
  return (
    <SettingsPage id="licences">
      <Section title={t('you.licences.food')}>
        {data?.sources.map(({ id, name, license }) => (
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
    </SettingsPage>
  )
}
