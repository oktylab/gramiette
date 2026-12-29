'use client'
import type { ReactElement } from 'react'
import { Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

export function GoalWeightRow({ goalKg }: { goalKg: number | null }): ReactElement {
  const { t, fmt } = useApp()
  return (
    <Row
      title={t('goal.weight')}
      value={goalKg ? fmt.weight(goalKg) : t('progress.none')}
      chevron
      href="/settings/plan#targetKg"
    />
  )
}
