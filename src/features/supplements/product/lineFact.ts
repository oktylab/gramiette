import type { NutrientNeeds } from '@/contracts/nutrients'
import type { Supplement } from '@/contracts/supplements'
import { isDriCode, isNutrientCode } from '@/domain/nutrients'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'
import { towardsNeed } from '@/rules/nutrients/forms'

export type LabelLine = Supplement['ingredients'][number]

// What the amount of a line comes to: "~160 mg magnesium, 40 % of a day". Undefined when there is nothing to add to it.
export function lineFact(
  line: LabelLine,
  servings: number,
  needs: NutrientNeeds['needs'],
  { t, fmt }: { t: T; fmt: Fmt },
): string | undefined {
  const { nutrientCode: code, elementalAmount, elementalSource, amountBasis } = line
  const isCompound = amountBasis === 'compound'
  if (!code || !isNutrientCode(code) || elementalAmount === null) {
    return t(isCompound ? 'supplements.noElement' : 'supplements.notCounted')
  }
  const amount = elementalAmount * servings
  const need = isDriCode(code) ? needs[code] : undefined
  const share = need
    ? t('supplements.ofDay', { pct: fmt.num((towardsNeed([line], code, amount) / need) * 100, 0) })
    : undefined
  if (!isCompound) return share
  // the weight of a chemical form is not what is in it
  const about = elementalSource === 'calculated' ? '~' : ''
  const element = `${about}${fmt.nutrient(code, amount)} ${t(`nutrient.${code}`).toLowerCase()}`
  return share ? `${element}, ${share}` : element
}
