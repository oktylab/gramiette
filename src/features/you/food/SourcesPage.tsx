import type { ReactElement } from 'react'
import { Section } from '@/components/ui'
import { FOOD_SOURCE_LIST } from '@/config/foodSources'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useApp } from '@/page/app/useApp'
import { SourceRow } from './SourceRow'
import { useFoodSources } from './useFoodSources'

// Which food databases a search looks through.
export function SourcesPage(): ReactElement {
  const { t } = useApp()
  const { isOn, turn } = useFoodSources()
  const rows = (ofCountry: boolean): ReactElement[] =>
    FOOD_SOURCE_LIST.filter(({ country }) => !!country === ofCountry).map((source) => (
      <SourceRow key={source.id} source={source} checked={isOn(source)} onChange={(on) => void turn(source, on)} />
    ))
  return (
    <SettingsPage id="sources">
      <Section>{rows(false)}</Section>
      <Section title={t('you.sources.tables')}>{rows(true)}</Section>
    </SettingsPage>
  )
}
