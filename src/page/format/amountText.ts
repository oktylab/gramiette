import type { Portion, Serving } from '@/domain/food'
import type { T } from '@/i18n'
import { isMeasure } from '@/rules/foods/portionLabel'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'
import { unitWord } from './portionWords'
import { unitOptions } from './unitOptions'

interface Spoken {
  t: T
  num: (value: number) => string
  imperial: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// "150 g", "2 × slice" or "1 pot": an amount as a person says it.
export function amountText({ amount, unit }: Portion, basis: NutritionBasis, { t, num, imperial }: Spoken): string {
  if (unit.startsWith('serving')) return servingText(amount, findServing(unit, basis.servings), { t, num })
  if (unit === 'package') return `${num(amount)} ${t('food.pack')}`
  const label = unitOptions(basis, t, imperial).find((option) => option.value === unit)?.label
  return `${num(amount)} ${label ?? unit}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function findServing(unit: string, servings: Serving[] = []): Serving | undefined {
  const exact = servings.find(({ id }) => `serving:${id}` === unit)
  // One's own portion that has not loaded is not the food's first one.
  return exact ?? (unit.startsWith('serving:u-') ? undefined : servings[0])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function servingText(amount: number, serving: Serving | undefined, { t, num }: Omit<Spoken, 'imperial'>): string {
  if (serving && serving.unit !== 'serving' && isMeasure(serving.label)) {
    const times = amount === 1 ? '' : `${num(amount)} × `
    return `${times}${num(serving.quantity)} ${serving.unit}`
  }
  const label = serving ? unitWord(serving.label, t) : t('food.portion')
  const name = label.replace(/^1\s+/, '')
  return amount === 1 && name !== label ? label : `${num(amount)} × ${name}`
}
