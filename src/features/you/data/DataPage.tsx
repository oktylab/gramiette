import { type ReactElement, useState } from 'react'
import { Item, Row, Section } from '@/components/ui'
import { ImportRow } from '@/features/you/import/ImportRow'
import { ImportSheet } from '@/features/you/import/ImportSheet'
import { useApp } from '@/page/app/useApp'
import { AutoBackup } from './AutoBackup'
import { BackupNow } from './BackupNow'
import { EraseSheet } from './EraseSheet'
import { ExportSheet } from './ExportSheet'
import { HealthSection } from './HealthSection'
import { MapsRow } from './MapsRow'
import { RestoreRow } from './RestoreRow'

export function DataPage(): ReactElement {
  const { t } = useApp()
  const [sheet, setSheet] = useState<'import' | 'export' | 'erase' | null>(null)
  return (
    <>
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
    </>
  )
}
