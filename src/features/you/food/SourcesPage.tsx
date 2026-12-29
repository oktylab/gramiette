import type { ReactElement } from 'react'
import { Section } from '@/components/ui'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useApp } from '@/page/app/useApp'
import { SourceRows } from './SourceRows'
import { useFoodSources } from './useFoodSources'

// Which food databases a search looks through.
export function SourcesPage(): ReactElement {
  const { t } = useApp()
  const sources = useFoodSources()
  return (
    <SettingsPage id="sources">
      <Section>
        <SourceRows ofCountry={false} {...sources} />
      </Section>
      <Section title={t('you.sources.tables')}>
        <SourceRows ofCountry {...sources} />
      </Section>
    </SettingsPage>
  )
}
