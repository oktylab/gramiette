import { useSuspenseQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiEmpty } from '@/frontend/components/ui'
import { YouExportActivityList } from '@/frontend/features/you/components/export/YouExportActivityList'
import type { YouExportChoice, YouExportWanted } from '@/frontend/features/you/schemas/youExport'
import { youActivitySpans } from '@/frontend/features/you/utils/data/youActivitySpans'
import { useApp } from '@/frontend/hooks/app/useApp'
import { activityQueries } from '@/frontend/queries/activityQueries'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouExportActivitiesProps {
  picked: ReadonlySet<string> | null
  onPick: (choice: YouExportChoice) => void
  onMake: (wanted: YouExportWanted) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouExportActivities(props: YouExportActivitiesProps): ReactElement {
  const { t } = useApp()
  const { items } = useSuspenseQuery(activityQueries.times()).data
  if (!items.length) return <UiEmpty icon="route" title={t('you.export.none')} />
  const moments = items.map(({ startedAt }) => startedAt)
  return <YouExportActivityList {...props} spans={youActivitySpans(moments, clockCalendar.localISO())} />
}
