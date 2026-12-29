'use client'
import type { ReactElement } from 'react'
import { Header } from '@/components/ui'
import { isDriCode, isNutrientCode } from '@/domain/nutrients'
import { useApp } from '@/page/app/useApp'
import { NutrientDetail } from './NutrientDetail'

interface NutrientScreenProps {
  code: string
}

export function NutrientScreen({ code }: NutrientScreenProps): ReactElement | null {
  const { t } = useApp()
  if (!isNutrientCode(code) || !isDriCode(code)) return null
  return (
    <>
      <Header title={t(`nutrient.${code}`)} back={{ label: t('progress.link.nutrients'), to: '/nutrients' }} />
      <NutrientDetail code={code} columns />
    </>
  )
}
