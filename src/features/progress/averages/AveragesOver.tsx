'use client'
import type { ReactElement } from 'react'
import { Empty } from '@/components/ui'
import { addDays } from '@/domain/days'
import { useHistory } from '@/features/progress/history/useHistory'
import { lastDays } from '@/features/progress/range/range'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { type AveragesBy, fromFirstLogged } from './average'
import { AverageCharts } from './AverageCharts'
import { AverageList } from './AverageList'

const DAYS_BACK: Record<AveragesBy, number> = { weeks: 182, months: 730 }

export function AveragesOver({ by }: { by: AveragesBy }): ReactElement {
  const { t } = useApp()
  const yesterday = addDays(localISO(), -1)
  const averages = fromFirstLogged(useHistory(lastDays(DAYS_BACK[by], yesterday))[by])
  if (!averages.length) return <Empty icon="chart" title={t('progress.notYet')} />
  return (
    <div className="mt-5 grid gap-6" key={by}>
      {averages.length > 1 && <AverageCharts by={by} averages={averages} />}
      <AverageList averages={averages} />
    </div>
  )
}
