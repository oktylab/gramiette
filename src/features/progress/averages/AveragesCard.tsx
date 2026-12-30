'use client'
import { type ReactElement, useState } from 'react'
import { DayPlate } from '@/components/nutrients/plate/DayPlate'
import { Card, IconButton } from '@/components/ui'
import { useReadyEnergy } from '@/features/progress/energy/useReadyEnergy'
import { useHistory } from '@/features/progress/history/useHistory'
import { wholeDays } from '@/features/progress/history/wholeDays'
import { useRange } from '@/features/progress/range/useRange'
import { useApp } from '@/page/app/useApp'
import { averageDay } from './average'
import { AveragesSheet } from './AveragesSheet'

export function AveragesCard(): ReactElement | null {
  const { t } = useApp()
  const [isOpen, setOpen] = useState(false)
  const { finished, hasFood } = useRange()
  const history = useHistory(finished)
  const energy = useReadyEnergy()

  const title = t('progress.link.averages')
  const whole = wholeDays(
    history.days.filter((day) => day.logged),
    energy,
  )
  if (!hasFood || !whole.length) return null
  const more = <IconButton icon="chart" label={t('progress.overTime')} onClick={() => setOpen(true)} />
  return (
    <Card title={title} action={more}>
      <DayPlate {...averageDay(whole)} isOver />
      {isOpen && <AveragesSheet history={history} onClose={() => setOpen(false)} />}
    </Card>
  )
}
