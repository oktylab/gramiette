'use client'
import { useSearchParams } from 'next/navigation'
import { type ReactElement, useState } from 'react'
import { ErrorBox, Header, Skeleton } from '@/components/ui'
import { addDays } from '@/domain/days'
import type { DriCode } from '@/domain/nutrients'
import { useNutrients } from '@/features/progress/useNutrients'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { NutrientReportView } from './NutrientReportView'
import { NutrientsControls, type Range } from './NutrientsControls'
import { NutrientsEmpty } from './NutrientsEmpty'

const DATE = /^\d{4}-\d{2}-\d{2}$/

export function NutrientsScreen(): ReactElement {
  const { t } = useApp()
  const asked = useSearchParams().get('date')
  const day = asked && DATE.test(asked) ? asked : null
  const [range, setRange] = useState<Range>(day ? '1' : '7')
  const [picked, setPicked] = useState<DriCode | null>(null)
  // Today is not over yet, so an average stops at yesterday.
  const to = day && range === '1' ? day : addDays(localISO(), -1)
  const { data, error, reload } = useNutrients(addDays(to, 1 - Number(range)), to)

  return (
    <>
      <Header title={t('progress.link.nutrients')} back={{ label: t('tab.progress'), to: '/progress' }} />
      <NutrientsControls day={day} range={range} onRange={setRange} />
      {error && <ErrorBox error={error} onRetry={() => void reload()} t={t} stale={!!data} />}
      {!data && !error && <Skeleton height={320} />}
      {data?.loggedDays === 0 && <NutrientsEmpty />}
      {!!data?.loggedDays && <NutrientReportView report={data} picked={picked} onPick={setPicked} />}
    </>
  )
}
