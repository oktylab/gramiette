import { nutrients, type NutrientReport } from '@/contracts/nutrients'
import { useAnswer } from '@/page/api/useAnswer'
import type { AnswerState } from '@/page/api/useAnswerAt'
import { localISO } from '@/page/format/days'

export function useNutrients(from: string, to: string): AnswerState<NutrientReport> {
  return useAnswer(nutrients.report, { query: { from, to, date: localISO() } })
}
