import type { DiaryDay } from '@/contracts/diary'
import type { NutrientCode } from '@/domain/nutrients'

export type Eaten = DiaryDay['totals']['combined']

// There is food, and none of it says how much it has. That is not zero.
export function isUnknown({ totals, count }: Eaten, code: NutrientCode): boolean {
  return count > 0 && totals[code] === undefined
}
