'use client'
import type { ReactElement } from 'react'
import { Header } from '@/components/ui'
import { isDriCode, isNutrientCode } from '@/domain/nutrients'
import { RangePicker } from '@/features/progress/range/RangePicker'
import { useRange } from '@/features/progress/range/useRange'
import { useApp } from '@/page/app/useApp'
import { NutrientDetail } from './NutrientDetail'

interface NutrientScreenProps {
  code: string
}

export function NutrientScreen({ code }: NutrientScreenProps): ReactElement | null {
  const { t } = useApp()
  const range = useRange()
  if (!isNutrientCode(code) || !isDriCode(code)) return null
  return (
    <>
      <Header
        title={t(`nutrient.${code}`)}
        back={{ label: t('progress.link.nutrients'), to: '/nutrients' }}
        right={<RangePicker range={range} />}
      />
      <NutrientDetail code={code} columns />
    </>
  )
}
