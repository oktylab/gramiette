import type { RingMetric } from '@/domain/rings'
import { MACROS } from '@/components/food/item/macros'

// The three macros have a colour of their own, everything else is ink.
export function metricColor(metric: RingMetric): string {
  return MACROS.find((macro) => macro.code === metric)?.color ?? 'var(--label)'
}
