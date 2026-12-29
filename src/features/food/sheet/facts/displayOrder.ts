import { NUTRIENT_CODES, type NutrientCode } from '@/domain/nutrients'

// What a label prints indented, under the macro it is a part of.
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

export const isPart = (code: NutrientCode): boolean => code in PART_OF

// As they come, but each part right below its macro. A part without its macro comes last.
export function displayOrder(codes: NutrientCode[]): NutrientCode[] {
  const parts = NUTRIENT_CODES.filter((code) => isPart(code) && codes.includes(code))
  const alone = codes.filter((code) => {
    const macro = PART_OF[code]
    return macro !== undefined && !codes.includes(macro)
  })
  const heads = codes.filter((code) => !isPart(code))
  return [...heads.flatMap((head) => [head, ...parts.filter((part) => PART_OF[part] === head)]), ...alone]
}
