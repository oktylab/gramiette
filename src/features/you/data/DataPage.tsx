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
import { ImportRow } from './import/ImportRow'
import { ImportSheet } from './import/ImportSheet'
import { MapsRow } from './MapsRow'
import { RestoreRow } from './RestoreRow'

// There is no other copy of the diary anywhere.
export function DataPage(): ReactElement {
  const { t } = useApp()
  const [sheet, setSheet] = useState<'import' | 'export' | 'erase' | null>(null)
  return (
    <SettingsPage id="data">
      <Section>
        <BackupNow />
        <AutoBackup />
        <RestoreRow />
      </Section>
      <HealthSection />
      <Section title={t('you.data.yours')}>
        <ImportRow onOpen={() => setSheet('import')} />
        <Item id="export">
          <Row title={t('you.export')} chevron onClick={() => setSheet('export')} />
        </Item>
        <MapsRow />
        <Item id="erase">
          <Row title={t('you.erase')} danger onClick={() => setSheet('erase')} />
        </Item>
      </Section>
      {sheet === 'import' && <ImportSheet onClose={() => setSheet(null)} />}
      {sheet === 'export' && <ExportSheet onClose={() => setSheet(null)} />}
      {sheet === 'erase' && <EraseSheet onClose={() => setSheet(null)} />}
    </SettingsPage>
  )
}
