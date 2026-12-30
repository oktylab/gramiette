'use client'
import { type ReactElement, useState } from 'react'
import { DayPlate } from '@/components/food'
import { Card, ErrorBox, IconButton, Skeleton } from '@/components/ui'
import { useHistory } from '@/features/progress/data/useHistory'
import type { Span } from '@/features/progress/range/range'
import { useReadyEnergy } from '@/features/progress/data/useReadyEnergy'
import { wholeDays } from '@/features/progress/data/wholeDays'
import { useApp } from '@/page/app/useApp'
import { AveragesSheet } from './AveragesSheet'
import { averageDay } from './averageDay'

// Not there while no whole day of the range has food.
export function AveragesCard({ days }: { days: Span }): ReactElement | null {
  const { t } = useApp()
  const [isOpen, setOpen] = useState(false)
  const { data: history, error, reload } = useHistory(days)
  const energy = useReadyEnergy()
  if (!history)
    return error ? <ErrorBox error={error} onRetry={() => void reload()} t={t} /> : <Skeleton height={260} />

  const title = t('progress.link.averages')
  const whole = wholeDays(
    history.days.filter((day) => day.logged),
    energy,
  )
  if (!whole.length) return null
  const more = <IconButton icon="chart" label={t('progress.overTime')} onClick={() => setOpen(true)} />
  return (
    <Card title={title} action={more}>
      <DayPlate {...averageDay(whole)} isOver />
      {isOpen && <AveragesSheet history={history} onClose={() => setOpen(false)} />}
    </Card>
  )
}
