import { useApp } from '@/page/app/useApp'
import { amountText } from '@/page/format/amountText'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'

export type AmountText = (basis: NutritionBasis, amount: number, unit: string) => string

export function useAmountText(): AmountText {
  const { t, fmt, user } = useApp()
  return (basis, amount, unit) =>
    amountText({ amount, unit }, basis, { t, num: fmt.num, imperial: user.unitSystem === 'imperial' })
}
