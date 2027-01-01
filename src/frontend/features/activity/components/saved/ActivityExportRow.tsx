import type { ReactElement } from 'react'
import { ExportMade } from '@/frontend/components/export/ExportMade'
import { ExportSheet } from '@/frontend/components/export/ExportSheet'
import { ExportWaiting } from '@/frontend/components/export/ExportWaiting'
import { UiRow } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useExport } from '@/frontend/hooks/export/useExport'
import { useExportActivities } from '@/frontend/hooks/export/useExportActivities'
import { titleOf } from '@/frontend/utils/activity/activityText'
import type { Activity } from '@/shared/schemas/activity/activities'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityExportRowProps {
  item: Activity
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityExportRow({ item }: ActivityExportRowProps): ReactElement {
  const { t } = useApp()
  const { work, make, drop } = useExport(useExportActivities())
  return (
    <>
      <UiRow icon="share" title={t('you.export.button')} value="GPX" hasChevron onClick={() => make([item])} />
      {work && (
        <ExportSheet title={t('you.export')} onClose={drop}>
          {work.is === 'making' && <ExportWaiting says={t('you.export.running')} what={titleOf(item, t)} />}
          {work.is === 'made' && <ExportMade file={work.file} onSaved={drop} />}
        </ExportSheet>
      )}
    </>
  )
}
