import { sumsText } from '@/components/food'
import type { ListedMeal } from '@/contracts/savedMeals'
import type { AmountText } from '@/features/library/useAmountText'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'
import { tidyName } from '@/page/format/foodName'

export function mealText({ name, items, totals }: ListedMeal, t: T, fmt: Fmt, amountText: AmountText): string {
  const foods = items.map((item) => `${amountText(item.snapshot, item.amount, item.unit)} ${tidyName(item.name)}`)
  return [name, '', ...foods, '', sumsText(totals.totals, t, fmt, totals.flags)].join('\n')
}
