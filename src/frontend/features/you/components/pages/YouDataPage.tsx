import { useQuery } from '@tanstack/react-query'
import { type ReactElement, useState } from 'react'
import { UiLater, UiRow, UiSection, UiRowBox } from '@/frontend/components/ui'
import { YouEraseSheet } from '@/frontend/features/you/components/data/YouEraseSheet'
import { YouExportLazy } from '@/frontend/features/you/components/export/YouExportLazy'
import { YouHealthSection } from '@/frontend/features/you/components/data/YouHealthSection'
import { YouRestoreRow } from '@/frontend/features/you/components/data/YouRestoreRow'
import { YouFileJobRow } from '@/frontend/features/you/components/data/YouFileJobRow'
import { YouImportLazy } from '@/frontend/features/you/components/import/YouImportLazy'
import { youSizeText } from '@/frontend/features/you/utils/data/youSizeText'
import { YouPageRow } from '@/frontend/features/you/components/settings/YouPageRow'
import { logQueries } from '@/frontend/queries/logQueries'
import { useApp } from '@/frontend/hooks/app/useApp'
import { usePhoneOfflineMaps } from '@/frontend/hooks/phone/usePhoneOfflineMaps'
import { formatMegabytes } from '@/frontend/utils/format/formatMegabytes'
import { sizeOf } from '@/frontend/utils/map/mapAreaNow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouDataPageProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouDataPage(_props: YouDataPageProps): ReactElement {
  const { t, fmt } = useApp()
  const mapsSize = usePhoneOfflineMaps().maps.reduce((sum, map) => sum + sizeOf(map), 0)
  const logs = useQuery(logQueries.pieces()).data
  const logsSize =
    logs &&
    youSizeText(
      logs.reduce((sum, { bytes }) => sum + bytes, 0),
      t,
      fmt,
    )
  const [sheet, setSheet] = useState<'import' | 'export' | 'logs' | 'erase' | null>(null)
  const close = (): void => setSheet(null)
  return (
    <>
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
        <YouRestoreRow />
        <UiRowBox id="logs">
          <UiRow title={t('you.logs')} value={logsSize} hasChevron onClick={() => setSheet('logs')} />
        </UiRowBox>
        <UiRowBox id="maps">
          <YouPageRow page="maps" value={t('you.maps.size', { n: formatMegabytes(fmt, mapsSize) })} />
        </UiRowBox>
        <UiRowBox id="erase">
          <UiRow title={t('you.erase')} isDanger onClick={() => setSheet('erase')} />
        </UiRowBox>
      </UiSection>
      {sheet === 'import' && (
        <UiLater>
          <YouImportLazy onClose={close} />
        </UiLater>
      )}
      {(sheet === 'export' || sheet === 'logs') && (
        <UiLater>
          <YouExportLazy begin={sheet === 'logs' ? { is: 'logs', span: null } : { is: 'kinds' }} onClose={close} />
        </UiLater>
      )}
      {sheet === 'erase' && <YouEraseSheet onClose={close} />}
    </>
  )
}
