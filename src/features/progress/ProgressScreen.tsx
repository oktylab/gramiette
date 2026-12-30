'use client'
import type { ReactElement } from 'react'
import { Header, Waits } from '@/components/ui'
import { AveragesCard } from '@/features/progress/averages/AveragesCard'
import { EnergyCard } from '@/features/progress/energy/EnergyCard'
import { CheckinCard } from '@/features/progress/overview/CheckinCard'
import { Links } from '@/features/progress/overview/Links'
import { RangePicker } from '@/features/progress/range/RangePicker'
import { WeightCard } from '@/features/progress/weight/WeightCard'
import { useApp } from '@/page/app/useApp'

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
