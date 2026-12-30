'use client'
import type { ReactElement } from 'react'
import { Header, Waits } from '@/components/ui'
import { isDriCode, isNutrientCode } from '@/domain/nutrients'
import { NutrientDetail } from '@/features/progress/nutrient/NutrientDetail'
import { RangePicker } from '@/features/progress/range/RangePicker'
import { useApp } from '@/page/app/useApp'

interface NutrientScreenProps {
  code: string
}

export function NutrientScreen({ code }: NutrientScreenProps): ReactElement | null {
  const { t } = useApp()
  if (!isNutrientCode(code) || !isDriCode(code)) return null
  return (
    <>
      <Header
        title={t(`nutrient.${code}`)}
        back={{ label: t('progress.link.nutrients'), to: '/nutrients' }}
        right={<RangePicker />}
      />
      <Waits name="nutrient">
        <NutrientDetail code={code} columns />
      </Waits>
    </>
  )
}
