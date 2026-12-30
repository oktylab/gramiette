import type { ReactElement } from 'react'
import { Section } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { SourceRows } from './SourceRows'
import { useFoodSources } from './useFoodSources'

// Which food databases a search looks through.
export function SourcesPage(): ReactElement {
  const { t } = useApp()
  const sources = useFoodSources()
  return (
    <>
      <Section>
        <SourceRows ofCountry={false} {...sources} />
      </Section>
      <Section title={t('you.sources.tables')}>
        <SourceRows ofCountry {...sources} />
      </Section>
    </>
  )
}
