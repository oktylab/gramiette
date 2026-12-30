import { NUTRIENT_CODES } from '@/domain/nutrients'
import type { FieldCode } from '@/features/food/contribute/foodDraft'

// In the order of a packet in Europe, so that it is typed from top to bottom. Every other nutrient is folded away.
export const LABEL: FieldCode[] = [
  'energy',
  'fat',
  'saturated_fat',
  'carbohydrate',
  'sugars',
  'fibre',
  'protein',
  'salt',
]
const ABOVE: readonly string[] = ['water', ...LABEL]
export const REST = NUTRIENT_CODES.flatMap((code) => (code === 'sodium' || ABOVE.includes(code) ? [] : [code]))
