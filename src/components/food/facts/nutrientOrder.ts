import type { NutrientNeeds } from '@/contracts/nutrients'
import { isDriCode, NUTRIENT_CODES, type NutrientCode } from '@/domain/nutrients'
import { type MacroTargets, targetOf } from '@/domain/targets'

const PART_OF: Partial<Record<NutrientCode, NutrientCode>> = {
  fibre: 'carbohydrate',
  sugars: 'carbohydrate',
  starch: 'carbohydrate',
  saturated_fat: 'fat',
  monounsaturated_fat: 'fat',
  polyunsaturated_fat: 'fat',
  trans_fat: 'fat',
  omega3_ala: 'fat',
  omega3_epa: 'fat',
  omega3_dha: 'fat',
}

interface Day {
  targets: MacroTargets | null | undefined
  needs: NutrientNeeds['needs'] | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function dayGoal(code: NutrientCode, { targets, needs }: Day): number | undefined {
  const target = code === 'water' ? undefined : targetOf(targets ?? null, code)
  return target || (isDriCode(code) ? needs?.[code] : undefined)
}

export const isPart = (code: NutrientCode): boolean => code in PART_OF

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function displayOrder(codes: NutrientCode[]): NutrientCode[] {
  const parts = NUTRIENT_CODES.filter((code) => isPart(code) && codes.includes(code))
  const alone = codes.filter((code) => {
    const macro = PART_OF[code]
    return macro !== undefined && !codes.includes(macro)
  })
  const heads = codes.filter((code) => !isPart(code))
  return [...heads.flatMap((head) => [head, ...parts.filter((part) => PART_OF[part] === head)]), ...alone]
}
