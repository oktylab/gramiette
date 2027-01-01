import type { ReactElement } from 'react'
import { UiEmpty } from '@/frontend/components/ui'
import { addDays } from '@/shared/utils/days'
import { useProgressHistory } from '@/frontend/features/progress/hooks/useProgressHistory'
import { lastDays } from '@/frontend/features/progress/utils/range/progressRange'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { type ProgressAveragesBy, fromFirstLogged } from '@/frontend/features/progress/utils/charts/progressAverage'
import { ProgressAverageCharts } from './ProgressAverageCharts'
import { ProgressAverageList } from './ProgressAverageList'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressAveragesOverProps {
  by: ProgressAveragesBy
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressAveragesOver({ by }: ProgressAveragesOverProps): ReactElement {
  const { t } = useApp()
  const yesterday = addDays(clockCalendar.localISO(), -1)
  const averages = fromFirstLogged(useProgressHistory(lastDays(by === 'weeks' ? 182 : 730, yesterday))[by])
  if (!averages.length) return <UiEmpty icon="chart" title={t('progress.notYet')} />
  return (
    <div className="mt-20 grid gap-24" key={by}>
      {averages.length > 1 && <ProgressAverageCharts by={by} averages={averages} />}
      <ProgressAverageList averages={averages} />
    </div>
  )
}
