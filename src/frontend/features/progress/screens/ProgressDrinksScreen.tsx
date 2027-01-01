'use client'
import type { ReactElement } from 'react'
import { UiHeader, UiWaitCard, UiWaiting } from '@/frontend/components/ui'
import { ProgressDrinkCards } from '@/frontend/features/progress/components/drinks/ProgressDrinkCards'
import { ProgressRangePicker } from '@/frontend/features/progress/components/range/ProgressRangePicker'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressDrinksScreenProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressDrinksScreen(_props: ProgressDrinksScreenProps): ReactElement {
  const { t } = useApp()
  return (
    <>
      <UiHeader
        title={t('progress.drinks')}
        back={{ label: t('tab.progress'), to: '/progress' }}
        right={<ProgressRangePicker />}
      />
      <UiWaiting fallback={<UiWaitCard height={130} />}>
        <ProgressDrinkCards />
      </UiWaiting>
    </>
  )
}
