import { nutrients, type NutrientReport } from '@/contracts/nutrients'
import type { Span } from '@/features/progress/range/range'
import { useData } from '@/page/api/useData'
import { localISO } from '@/page/format/days'

export function useNutrients(days: Span): NutrientReport {
  return useData(nutrients.report, { query: { ...days, date: localISO() } })
}
