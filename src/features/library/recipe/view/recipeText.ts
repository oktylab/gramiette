import { sumsText } from '@/components/food'
import type { Recipe } from '@/contracts/recipes'
import type { AmountText } from '@/features/library/useAmountText'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'
import { tidyName } from '@/page/format/foodName'

export function recipeText(recipe: Recipe, t: T, fmt: Fmt, amountText: AmountText): string {
  const { name, servings, ingredients, nutrition, notes } = recipe
  const foods = ingredients.map(
    (item) => `${amountText(item.snapshot, item.amount, item.unit)} ${tidyName(item.snapshot.name)}`,
  )
  const portion = t('library.perPortion.out', { sums: sumsText(nutrition.perServing, t, fmt, nutrition.flags) })
  const written = notes ? ['', notes] : []
  return [name, t('library.portions', { n: fmt.num(servings) }), '', ...foods, '', portion, ...written].join('\n')
}
