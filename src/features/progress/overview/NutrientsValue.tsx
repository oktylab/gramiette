'use client'
import { useNutrients } from '@/features/progress/data/useNutrients'
import { lowText } from '@/features/progress/nutrients/report/lowText'
import { useRange } from '@/features/progress/range/useRange'
import { useApp } from '@/page/app/useApp'

export function NutrientsValue(): string | null {
  const { t } = useApp()
  const range = useRange()
  const { data } = useNutrients(range && range.finished)
  return data ? lowText(data.items, t) : null
}
