'use client'
import type { ReactElement } from 'react'
import { UiHeader, UiWaitCard, UiWaiting } from '@/frontend/components/ui'
import { isDriCode, isNutrientCode } from '@/shared/calculations/nutrients/nutrientMap'
import { ProgressNutrientDetail } from '@/frontend/features/progress/components/nutrient/ProgressNutrientDetail'
import { ProgressRangePicker } from '@/frontend/features/progress/components/range/ProgressRangePicker'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressNutrientScreenProps {
  code: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressNutrientScreen({ code }: ProgressNutrientScreenProps): ReactElement | null {
  const { t } = useApp()
  if (!isNutrientCode(code) || !isDriCode(code)) return null
  return (
    <>
      <UiHeader
        title={t(`nutrient.${code}`)}
        back={{ label: t('progress.link.nutrients'), to: '/nutrients' }}
        right={<ProgressRangePicker />}
      />
      <UiWaiting fallback={<UiWaitCard />}>
        <ProgressNutrientDetail code={code} hasColumns />
      </UiWaiting>
    </>
  )
}
