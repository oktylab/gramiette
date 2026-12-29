import { MACROS } from '@/components/food/item/macros'
import type { RingMetric } from '@/domain/rings'

// The three macros have a colour of their own, everything else is ink.
export function metricColor(metric: RingMetric): string {
  return MACROS.find((macro) => macro.code === metric)?.color ?? 'var(--label)'
}
