'use client'
import { addDays } from '@/domain/days'
import { lowText } from '@/features/progress/nutrients/report/lowText'
import { useNutrients } from '@/features/progress/data/useNutrients'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'

export function NutrientsValue(): string | null {
  const { t } = useApp()
  const yesterday = addDays(localISO(), -1)
  const { data } = useNutrients(addDays(yesterday, -6), yesterday)
  return data ? lowText(data.items, t) : null
}
