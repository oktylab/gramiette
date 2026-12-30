import { KCAL_PER_G, MACRO_CODES } from '@/domain/macros'
import { sum } from '@/domain/numbers'
import type { Eaten } from '@/features/today/overview/eaten'

// Labels round, and fibre counts a little: less than this is not worth a word.
const TOLERATED = { kcal: 50, share: 0.05 }

// The kcal that no macro accounts for: a food of which only the calories are known, or alcohol.
export function unexplained({ totals }: Eaten): number {
  const kcal = totals.energy ?? 0
  const rest = kcal - sum(MACRO_CODES.map((code) => (totals[code] ?? 0) * KCAL_PER_G[code]))
  return rest > Math.max(TOLERATED.kcal, kcal * TOLERATED.share) ? rest : 0
}
