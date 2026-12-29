import type { CalendarMetric } from './measures'
import type { T } from '@/i18n'

export function metricName(metric: CalendarMetric, t: T): string {
  if (metric === 'activity') return t('tab.activity')
  return metric === 'water' ? t('progress.water') : t(`nutrient.${metric}`)
}
