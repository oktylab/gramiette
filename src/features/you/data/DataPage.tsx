import { type ReactElement, useState } from 'react'
import { Item } from '@/components/settings/Item'
import { Row, Section } from '@/components/ui'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useApp } from '@/page/app/useApp'
import { AutoBackup } from './AutoBackup'
import { BackupNow } from './BackupNow'
import { EraseSheet } from './EraseSheet'
import { ExportSheet } from './ExportSheet'
import { HealthSection } from './HealthSection'
import { MapsRow } from './MapsRow'

// There is no other copy of the diary anywhere.
export function DataPage(): ReactElement {
  const { t } = useApp()
  const [sheet, setSheet] = useState<'export' | 'erase' | null>(null)
  return (
    <SettingsPage id="data">
      <BackupNow />
      <AutoBackup />
      <HealthSection />
      <Section>
        <MapsRow />
        <Item id="export">
          <Row title={t('you.export')} chevron onClick={() => setSheet('export')} />
        </Item>
        <Item id="erase">
          <Row title={t('you.erase')} danger onClick={() => setSheet('erase')} />
        </Item>
      </Section>
      {sheet === 'export' && <ExportSheet onClose={() => setSheet(null)} />}
      {sheet === 'erase' && <EraseSheet onClose={() => setSheet(null)} />}
    </SettingsPage>
  )
}
