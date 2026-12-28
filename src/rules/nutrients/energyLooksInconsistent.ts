import { sum } from '@/domain/numbers'
import type { NutrientMap } from '@/domain/nutrients'

// Labels round and count polyols and organic acids their own way: only what is off by more than both is a mistake.
const TOLERATED = { kcal: 40, share: 0.25 }

// Whether the stated energy and the one the macros give disagree. Marks a doubtful label, never fills a gap.
export function energyLooksInconsistent(nutrients: NutrientMap): boolean {
  const { energy, protein, carbohydrate, fat, alcohol = 0, fibre = 0 } = nutrients
  if (energy === undefined || protein === undefined || carbohydrate === undefined || fat === undefined) return false
  // Atwater general factors, kcal per g; https://www.fao.org/4/y5022e/y5022e04.htm
  const worked = sum([4 * protein, 4 * carbohydrate, 9 * fat, 7 * alcohol, 2 * fibre])
  const tolerated = Math.max(TOLERATED.kcal, TOLERATED.share * Math.max(worked, energy))
  return Math.abs(worked - energy) > tolerated
}
