import { nutrients, type NutrientReport } from '@/contracts/nutrients'
import type { Span } from '@/features/progress/range/range'
import { useAnswer } from '@/page/api/useAnswer'
import type { AnswerState } from '@/page/api/useAnswerAt'
import { localISO } from '@/page/format/days'

// Waits for the days while they are not known.
export function useNutrients(days: Span | null): AnswerState<NutrientReport> {
  return useAnswer(nutrients.report, days && { query: { ...days, date: localISO() } })
}
