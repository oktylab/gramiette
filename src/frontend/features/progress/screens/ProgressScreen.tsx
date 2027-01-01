'use client'
import Skeleton from 'react-loading-skeleton'
import { NutrientDayPlate } from '@/frontend/components/nutrients/NutrientDayPlate'
import type { ReactElement } from 'react'
import { UiAnswer, UiCard, UiColumn, UiColumns, UiHeader, UiWaitCard, UiWaiting } from '@/frontend/components/ui'
import { ProgressAveragesCard } from '@/frontend/features/progress/components/averages/ProgressAveragesCard'
import { ProgressEnergyCard } from '@/frontend/features/progress/components/energy/ProgressEnergyCard'
import { ProgressCheckinCard } from '@/frontend/features/progress/components/overview/ProgressCheckinCard'
import { ProgressLinkRows } from '@/frontend/features/progress/components/overview/ProgressLinkRows'
import { ProgressRangePicker } from '@/frontend/features/progress/components/range/ProgressRangePicker'
import { ProgressWeightCard } from '@/frontend/features/progress/components/weight/ProgressWeightCard'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressScreenProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressScreen(_props: ProgressScreenProps): ReactElement {
  const { t } = useApp()
  const verdict = (
    <UiAnswer>
      <Skeleton count={1.6} />
    </UiAnswer>
  )
  const averages = (
    <UiCard title={<Skeleton width="7em" />}>
      <NutrientDayPlate />
    </UiCard>
  )
  return (
    <>
      <UiHeader title={t('tab.progress')} right={<ProgressRangePicker />} />
      <UiColumns>
        <UiColumn>
          <UiWaiting fallback={verdict}>
            <ProgressCheckinCard />
          </UiWaiting>
          <UiWaiting fallback={<UiWaitCard />}>
            <ProgressWeightCard />
          </UiWaiting>
          <UiWaiting fallback={<UiWaitCard height={160} />}>
            <ProgressEnergyCard />
          </UiWaiting>
        </UiColumn>
        <UiColumn>
          <UiWaiting fallback={averages}>
            <ProgressAveragesCard />
          </UiWaiting>
          <ProgressLinkRows />
        </UiColumn>
      </UiColumns>
    </>
  )
}
