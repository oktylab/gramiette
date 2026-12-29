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

// The answer of the week first, then the numbers, then the ways to other pages. A card stands there once it can say something.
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
          {range?.hasFood && <EnergyCard days={range.finished} />}
        </div>
        <div className="col">
          {range?.hasFood && <AveragesCard days={range.finished} />}
          <Links />
        </div>
      </div>
    </>
  )
}
