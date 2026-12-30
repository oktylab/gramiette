'use client'
import { useNutrients } from '@/features/progress/data/useNutrients'
import { lowText } from '@/features/progress/nutrients/report/lowText'
import { useRange } from '@/features/progress/range/useRange'
import { useApp } from '@/page/app/useApp'

export function NutrientsValue(): string | null {
  const { t } = useApp()
  const { finished } = useRange()
  return lowText(useNutrients(finished).items, t)
}
