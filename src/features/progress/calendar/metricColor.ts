import { MACROS } from '@/components/food/item/macros'
import type { CalendarMetric } from './measures'

// The three macros have a colour of their own, everything else is ink.
export function metricColor(metric: CalendarMetric): string {
  return MACROS.find((macro) => macro.code === metric)?.color ?? 'var(--label)'
}
