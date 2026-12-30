'use client'
import type { ReactElement } from 'react'
import { Header, Waits } from '@/components/ui'
import { RangePicker } from '@/features/progress/range/RangePicker'
import { useApp } from '@/page/app/useApp'
import { AveragesCard } from './averages/AveragesCard'
import { CheckinCard } from './CheckinCard'
import { EnergyCard } from './energy/EnergyCard'
import { Links } from './Links'
import { WeightCard } from './weight/WeightCard'

// The answer of the week first, then the numbers, then the ways to other pages. A card stands there once it can say something.
export function ProgressScreen(): ReactElement {
  const { t } = useApp()
  return (
    <>
      <Header title={t('tab.progress')} right={<RangePicker />} />
      <Waits name="progress">
        <div className="cols">
          <div className="col">
            <Waits name="progress.verdict">
              <CheckinCard />
            </Waits>
            <Waits name="progress.weight">
              <WeightCard />
            </Waits>
            <Waits name="progress.energy">
              <EnergyCard />
            </Waits>
          </div>
          <div className="col">
            <Waits name="progress.averages">
              <AveragesCard />
            </Waits>
            <Links />
          </div>
        </div>
      </Waits>
    </>
  )
}
