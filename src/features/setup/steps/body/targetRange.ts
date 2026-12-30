import { bodyRanges, type Draft } from '@/features/setup/draft/draft'
import { leastHealthyKg, SAME_WEIGHT } from '@/rules/energy/goal'

interface Range {
  min: number
  max: number
}

// Of the goal weight there is only the side the goal lies on, and nothing too light.
export function targetRange({ goal, weightKg, heightCm }: Draft): Range {
  const ranges = bodyRanges()
  const now = weightKg ?? ranges.weightKg.min
  if (goal === 'gain') return { min: now + SAME_WEIGHT, max: ranges.weightKg.max }
  const most = now - SAME_WEIGHT
  const least = Math.max(ranges.weightKg.min, leastHealthyKg(heightCm ?? ranges.heightCm.min))
  return { min: Math.min(least, most - 1), max: most }
}
