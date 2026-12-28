import { NUTRIENT_CODES, type NutrientCode } from '@/domain/nutrients'
import type { T } from '@/i18n'
import { hasWords, plainWords } from './plainWords'

// Names on labels that are not the name the app uses.
const ALSO: Partial<Record<NutrientCode, string[]>> = {
  vitamin_a: ['retinol'],
  vitamin_b1: ['thiamin', 'thiamine'],
  vitamin_b2: ['riboflavin', 'riboflavine'],
  vitamin_b3: ['niacin', 'niacine', 'niacinamide', 'nicotinamide'],
  vitamin_b5: ['pantothenic acid', 'acide pantothenique'],
  vitamin_b7: ['biotin', 'biotine'],
  vitamin_b9: ['folate', 'folic acid', 'acide folique', 'folates'],
  vitamin_b12: ['cobalamin', 'cobalamine'],
  vitamin_c: ['ascorbic acid', 'acide ascorbique'],
  vitamin_d: ['vitamin d3', 'vitamin d2', 'vitamine d3', 'vitamine d2', 'cholecalciferol'],
  vitamin_k: ['vitamin k1', 'vitamin k2', 'vitamine k1', 'vitamine k2'],
  omega3_epa: ['epa'],
  omega3_dha: ['dha'],
}

// What an ingredient of a label most likely is, read from its name. Only a proposal: the row shows it.
export function guessNutrient(ingredient: string, t: T): NutrientCode | null {
  const text = plainWords(ingredient)
  const hits = NUTRIENT_CODES.flatMap((code) => {
    if (code === 'water') return []
    const names = [plainWords(t(`nutrient.${code}`)), code.replace(/_/g, ' '), ...(ALSO[code] ?? [])]
    return names.filter((name) => hasWords(text, name)).map((name) => ({ code, length: name.length }))
  })
  // the longest: "saturated fat" before "fat"
  return hits.sort((a, b) => b.length - a.length)[0]?.code ?? null
}
