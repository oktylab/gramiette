'use client'
import { useSearchParams } from 'next/navigation'
import { type ReactElement, useState } from 'react'
import { ErrorBox, Header, Info, Skeleton } from '@/components/ui'
import { isDay } from '@/domain/days'
import type { DriCode } from '@/domain/nutrients'
import { useNutrients } from '@/features/progress/data/useNutrients'
import { RangePicker } from '@/features/progress/range/RangePicker'
import { useRange } from '@/features/progress/range/useRange'
import { useApp } from '@/page/app/useApp'
import { NutrientReportView } from './NutrientReportView'

// Over the days of all charts, or the one day it was opened for.
export function NutrientsScreen(): ReactElement {
  const { t } = useApp()
  const asked = useSearchParams().get('date')
  const date = asked && isDay(asked) ? asked : null
  const [isShown, show] = useState(true)
  const [picked, setPicked] = useState<DriCode | null>(null)
  const range = useRange()
  const days = date && isShown ? { from: date, to: date } : (range?.finished ?? null)
  const { data, error, reload } = useNutrients(days)
  const name = t('progress.link.nutrients')
  const title = (
    <span className="inline-flex items-center gap-2">
      {name}
      <Info title={name} wiki="how-to-read-your-micronutrients" more={t('wiki.readMore')}>
        {t('progress.nutr.info')}
      </Info>
    </span>
  )
  return (
    <>
      <Header
        title={title}
        back={{ label: t('tab.progress'), to: '/progress' }}
        right={<RangePicker range={range} day={date ? { date, isShown, show } : null} />}
      />
      {error && <ErrorBox error={error} onRetry={() => void reload()} t={t} stale={!!data} />}
      {!data && !error && <Skeleton height={320} />}
      {data && <NutrientReportView report={data} picked={picked} onPick={setPicked} />}
    </>
  )
}
