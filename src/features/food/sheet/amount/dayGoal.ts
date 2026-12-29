import type { NutrientNeeds } from '@/contracts/nutrients'
import { isDriCode, type NutrientCode } from '@/domain/nutrients'
import type { MacroTargets } from '@/domain/targets'

const TARGETS: Partial<Record<NutrientCode, keyof MacroTargets>> = {
  energy: 'energy',
  protein: 'protein',
  carbohydrate: 'carbohydrate',
  fat: 'fat',
  fibre: 'fibre',
  sugars: 'sugars',
  saturated_fat: 'saturatedFat',
  sodium: 'sodium',
}

interface Day {
  targets: MacroTargets | null | undefined
  needs: NutrientNeeds['needs'] | undefined
}

// What an amount is a share of: the target of that day, or what the person needs, as the Nutrients page has it.
export function dayGoal(code: NutrientCode, { targets, needs }: Day): number | undefined {
  const name = TARGETS[code]
  return (name && targets?.[name]) || (isDriCode(code) ? needs?.[code] : undefined)
}
