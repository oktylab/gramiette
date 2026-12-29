'use client'
import type { ReactElement } from 'react'
import { Icon, Menu, Segmented } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { CalendarView } from './calendarView'
import { CALENDAR_METRICS, type CalendarMetric } from './metric/measures'
import { metricName } from './metric/metricName'

type Kind = CalendarView['kind']

interface CalendarControlsProps {
  kind: Kind
  onKind: (kind: Kind) => void
  metric: CalendarMetric
  onMetric: (metric: CalendarMetric) => void
  /** back to today, when it is out of view */
  onToday?: () => void
}

export function CalendarControls({ kind, onKind, metric, onMetric, onToday }: CalendarControlsProps): ReactElement {
  const { t } = useApp()
  const metrics = CALENDAR_METRICS.map((option) => ({
    label: metricName(option, t),
    checked: option === metric,
    onClick: () => onMetric(option),
  }))
  return (
    <div className="ctl mb-4">
      <Segmented
        label={t('progress.cal.view')}
        value={kind}
        onChange={onKind}
        options={[
          { value: 'month', label: t('progress.month') },
          { value: 'year', label: t('progress.year') },
        ]}
      />
      <Menu className="chip" label={t('progress.cal.metric')} items={metrics}>
        {metricName(metric, t)} <Icon name="chevronDown" />
      </Menu>
      {onToday && (
        <button type="button" className="btn xs" onClick={onToday}>
          {t('common.today')}
        </button>
      )}
    </div>
  )
}
