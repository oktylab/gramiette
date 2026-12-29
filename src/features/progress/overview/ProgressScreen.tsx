'use client'
import type { ReactElement } from 'react'
import { Header } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { AveragesCard } from './averages/AveragesCard'
import { CheckinCard } from './CheckinCard'
import { EnergyCard } from './energy/EnergyCard'
import { Links } from './Links'
import { WeightCard } from './weight/WeightCard'

// The answer of the week first, then the numbers, then the ways to other pages. Each is there from the first day on.
export function ProgressScreen(): ReactElement {
  const { t } = useApp()
  return (
    <>
      <Header title={t('tab.progress')} />
      <div className="cols">
        <div className="col">
          <CheckinCard />
          <WeightCard />
          <EnergyCard />
        </div>
        <div className="col">
          <AveragesCard />
          <Links />
        </div>
      </div>
    </>
  )
}
