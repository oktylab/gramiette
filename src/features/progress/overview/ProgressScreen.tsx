'use client'
import type { ReactElement } from 'react'
import { Header, Skeleton } from '@/components/ui'
import { RangePicker } from '@/features/progress/range/RangePicker'
import { useRange } from '@/features/progress/range/useRange'
import { useApp } from '@/page/app/useApp'
import { AveragesCard } from './averages/AveragesCard'
import { CheckinCard } from './CheckinCard'
import { EnergyCard } from './energy/EnergyCard'
import { Links } from './Links'
import { WeightCard } from './weight/WeightCard'

// The answer of the week first, then the numbers, then the ways to other pages. Each is there from the first day on.
export function ProgressScreen(): ReactElement {
  const { t } = useApp()
  const range = useRange()
  return (
    <>
      <Header title={t('tab.progress')} right={<RangePicker range={range} />} />
      <div className="cols">
        <div className="col">
          <CheckinCard />
          {range ? <WeightCard days={range.days} showsGoal={range.range === 'goal'} /> : <Skeleton height={380} />}
          {range ? <EnergyCard days={range.finished} /> : <Skeleton height={320} />}
        </div>
        <div className="col">
          {range && <AveragesCard days={range.finished} />}
          <Links />
        </div>
      </div>
    </>
  )
}
