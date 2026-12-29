'use client'
import { type ReactElement, useState } from 'react'
import { Empty, Segmented, Sheet, Skeleton } from '@/components/ui'
import type { History } from '@/contracts/history'
import { addDays } from '@/domain/days'
import { lastDays } from '@/features/progress/range/range'
import { useHistory } from '@/features/progress/useHistory'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { AverageCharts } from './AverageCharts'
import { AverageList } from './AverageList'
import { type AveragesBy, fromFirstLogged } from './averages'
import { FoodFacts } from './FoodFacts'

// Half a year of weeks, or two years of months.
const DAYS_BACK: Record<AveragesBy, number> = { weeks: 182, months: 730 }

interface AveragesSheetProps {
  /** of the days that the page shows */
  history: History
  onClose: () => void
}

export function AveragesSheet({ history, onClose }: AveragesSheetProps): ReactElement {
  const { t } = useApp()
  const [by, setBy] = useState<AveragesBy>('weeks')
  const yesterday = addDays(localISO(), -1)
  const { data } = useHistory(lastDays(DAYS_BACK[by], yesterday))
  const averages = fromFirstLogged(data?.[by] ?? [])
  return (
    <Sheet open onClose={onClose} title={t('progress.link.averages')} full>
      <Segmented
        value={by}
        onChange={setBy}
        label={t('progress.link.averages')}
        options={[
          { value: 'weeks', label: t('progress.weeks') },
          { value: 'months', label: t('progress.months') },
        ]}
      />
      <FoodFacts history={history} />
      {!data && (
        <div className="mt-5">
          <Skeleton height={300} />
        </div>
      )}
      {data && !averages.length && <Empty icon="chart" title={t('progress.notYet')} />}
      {averages.length > 0 && (
        <div className="mt-5 grid gap-6" key={by}>
          {averages.length > 1 && <AverageCharts by={by} averages={averages} />}
          <AverageList averages={averages} />
        </div>
      )}
    </Sheet>
  )
}
