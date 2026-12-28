import type { RingMetric } from '@/domain/rings'
import type { T } from '@/i18n'

export function metricName(metric: RingMetric, t: T): string {
  if (metric === 'supplements') return t('progress.supplements')
  return metric === 'water' ? t('progress.water') : t(`nutrient.${metric}`)
}
