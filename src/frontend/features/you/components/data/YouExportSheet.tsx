import { useMutation } from '@tanstack/react-query'
import { CSV_KINDS } from '@/shared/enums/dataFiles'
import type { ReactElement } from 'react'
import { UiRow, UiSheet, UiPanel } from '@/frontend/components/ui'
import { APP } from '@/shared/config/system/app'
import { dataFiles } from '@/shared/schemas/profile/dataFiles'
import { pathTo } from '@/shared/core/endpoint'
import { youExportActivities } from '@/frontend/features/you/services/youExportActivities'
import { useApp } from '@/frontend/hooks/app/useApp'
import { saveFromApi } from '@/frontend/services/phone/phoneShare'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouExportSheetProps { onClose: () => void }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouExportSheet({ onClose }: YouExportSheetProps): ReactElement {
  const { t } = useApp()
  const { mutate, isPending, variables } = useMutation({
    meta: { invalidates: QUERY_OUTDATES.nothing },
    mutationFn: ({ work }: { file: string; work: () => Promise<void> }) => work(),
  })
  const making = isPending ? variables.file : null

  function make(file: string, work: () => Promise<void>): void {
    if (!isPending) mutate({ file, work })
  }
  const saveAs = (file: string, query: { format?: string; kind?: string }): void =>
    make(file, () => saveFromApi(pathTo(dataFiles.export, { query }), `${APP.id}-${file}`))

  const says = (file: string, kind: string): string => (making === file ? t('you.export.running') : kind)
  return (
    <UiSheet isOpen onClose={onClose} title={t('you.export')}>
      <UiPanel>
        <UiRow
          title={t('you.export.json')}
          value={says('export.json', 'JSON')}
          onClick={() => saveAs('export.json', {})}
        />
        <UiRow
          title={t('you.export.activities')}
          value={says('activities', 'GPX')}
          onClick={() => make('activities', youExportActivities)}
        />
        {CSV_KINDS.map((kind) => (
          <UiRow
            key={kind}
            title={t(`you.export.${kind}`)}
            value={says(`${kind}.csv`, 'CSV')}
            onClick={() => saveAs(`${kind}.csv`, { format: 'csv', kind })}
          />
        ))}
      </UiPanel>
    </UiSheet>
  )
}
