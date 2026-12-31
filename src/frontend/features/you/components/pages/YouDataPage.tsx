import { type ReactElement, useState } from 'react'
import { UiRow, UiSection, UiRowBox } from '@/frontend/components/ui'
import { YouAutoBackup } from '@/frontend/features/you/components/data/YouAutoBackup'
import { YouEraseSheet } from '@/frontend/features/you/components/data/YouEraseSheet'
import { YouExportSheet } from '@/frontend/features/you/components/data/YouExportSheet'
import { YouHealthSection } from '@/frontend/features/you/components/data/YouHealthSection'
import { YouRestoreRow } from '@/frontend/features/you/components/data/YouRestoreRow'
import { YouFileJobRow } from '@/frontend/features/you/components/data/YouFileJobRow'
import { YouImportSheet } from '@/frontend/features/you/components/import/YouImportSheet'
import { YouPageRow } from '@/frontend/features/you/components/settings/YouPageRow'
import { useYouBackup } from '@/frontend/features/you/hooks/useYouBackup'
import { useApp } from '@/frontend/hooks/app/useApp'
import { usePhoneOfflineMaps } from '@/frontend/hooks/phone/usePhoneOfflineMaps'
import { relDay } from '@/frontend/services/clock/clockDays'
import { formatMegabytes } from '@/frontend/utils/format/formatMegabytes'
import { sizeOf } from '@/frontend/utils/map/mapAreaNow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouDataPageProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouDataPage(_props: YouDataPageProps): ReactElement {
  const { t, fmt } = useApp()
  const { last, backUp } = useYouBackup()
  const mapsSize = usePhoneOfflineMaps().maps.reduce((sum, map) => sum + sizeOf(map), 0)
  const [sheet, setSheet] = useState<'import' | 'export' | 'erase' | null>(null)
  const close = (): void => setSheet(null)
  return (
    <>
      <UiSection>
        <YouFileJobRow
          kind="backup"
          title={t('you.backup.now')}
          running={t('you.backup.running')}
          value={last ? relDay(last, t, fmt.date) : t('you.backup.never')}
          onGo={() => backUp()}
        />
        <YouAutoBackup />
        <YouRestoreRow />
      </UiSection>
      <YouHealthSection />
      <UiSection title={t('you.data.yours')}>
        <YouFileJobRow
          kind="import"
          title={t('you.import')}
          running={t('you.import.running')}
          onGo={() => setSheet('import')}
        />
        <UiRowBox id="export">
          <UiRow title={t('you.export')} hasChevron onClick={() => setSheet('export')} />
        </UiRowBox>
        <UiRowBox id="maps">
          <YouPageRow page="maps" value={t('you.maps.size', { n: formatMegabytes(fmt, mapsSize) })} />
        </UiRowBox>
        <UiRowBox id="erase">
          <UiRow title={t('you.erase')} isDanger onClick={() => setSheet('erase')} />
        </UiRowBox>
      </UiSection>
      {sheet === 'import' && <YouImportSheet onClose={close} />}
      {sheet === 'export' && <YouExportSheet onClose={close} />}
      {sheet === 'erase' && <YouEraseSheet onClose={close} />}
    </>
  )
}
