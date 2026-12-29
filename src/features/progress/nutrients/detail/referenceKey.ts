import type { NutrientItem } from '@/contracts/nutrients'

export function referenceKey({
  own,
  limit,
}: NutrientItem): 'progress.nutr.yours' | 'progress.nutr.limit' | 'progress.of' {
  if (own) return 'progress.nutr.yours'
  return limit ? 'progress.nutr.limit' : 'progress.of'
}
