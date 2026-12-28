'use client'
import type { ReactElement } from 'react'
import { arrivalDay } from '@/components/goal/arrivalDay'
import { Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface GoalWeightRowProps {
  goalKg: number | null
  /** the day the forecast reaches it, null when it never does or is not shown */
  on: string | null
  today: string
}

export function GoalWeightRow({ goalKg, on, today }: GoalWeightRowProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <Row
      title={t('goal.weight')}
      subtitle={goalKg && on ? t('goal.around', { date: arrivalDay(on, today, fmt) }) : undefined}
      value={goalKg ? fmt.weight(goalKg) : t('progress.none')}
      chevron
      href="/settings/goal#targetKg"
    />
  )
}
