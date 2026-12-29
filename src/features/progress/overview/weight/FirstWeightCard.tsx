'use client'
import { type ReactElement, useState } from 'react'
import { WeighSheet } from '@/components/body/WeighSheet'
import { LineChart } from '@/components/charts'
import { Card } from '@/components/ui'
import { addDays, eachDate } from '@/domain/days'
import { useApp } from '@/page/app/useApp'

const DAYS = 30

interface FirstWeightCardProps {
  today: string
  goalKg: number | null
}

// The chart before the first weigh-in: its days, and the goal when there is one.
export function FirstWeightCard({ today, goalKg }: FirstWeightCardProps): ReactElement {
  const { t, fmt } = useApp()
  const [isOpen, setOpen] = useState(false)
  const dates = eachDate(addDays(today, 1 - DAYS), today)
  return (
    <Card title={t('progress.weight')}>
      <LineChart
        label={t('progress.weight')}
        dates={dates}
        lines={[{ values: dates.map(() => null) }]}
        goal={goalKg ? { value: fmt.weightValue(goalKg), name: t('progress.goal') } : null}
        format={(value) => fmt.num(value, 1)}
      />
      <button type="button" className="btn primary mt-4" onClick={() => setOpen(true)}>
        {t('progress.weigh')}
      </button>
      {isOpen && <WeighSheet lastKg={null} onClose={() => setOpen(false)} />}
    </Card>
  )
}
