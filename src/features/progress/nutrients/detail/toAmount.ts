import type { NutrientHistory } from '@/contracts/nutrients'
import type { AmountDay } from '@/features/progress/amountColumns'

export function toAmount({ date, amount, partial }: NutrientHistory['days'][number]): AmountDay {
  return { date, value: amount, isLeast: partial }
}
