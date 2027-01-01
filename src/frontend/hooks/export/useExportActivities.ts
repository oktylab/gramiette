import { useActivityWayText } from '@/frontend/hooks/activity/useActivityWayText'
import { useApp } from '@/frontend/hooks/app/useApp'
import { exportActivities } from '@/frontend/services/exportActivities'
import type { PhoneFile } from '@/frontend/services/phone/phoneShare'
import { exportGpxNames } from '@/frontend/utils/export/exportGpxNames'
import type { ActivityLine } from '@/shared/schemas/activity/activities'
import type { ExportCall } from './useExport'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useExportActivities(): (call: ExportCall<ActivityLine[]>) => Promise<PhoneFile | null> {
  const { t } = useApp()
  const way = useActivityWayText()
  return (call) => exportActivities({ ...call, namesOf: (line) => exportGpxNames(line, t, way) })
}
