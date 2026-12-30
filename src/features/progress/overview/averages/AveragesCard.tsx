'use client'
import { type ReactElement, useState } from 'react'
import { DayPlate } from '@/components/food'
import { Card, IconButton } from '@/components/ui'
import { useHistory } from '@/features/progress/data/useHistory'
import { useRange } from '@/features/progress/range/useRange'
import { useReadyEnergy } from '@/features/progress/data/useReadyEnergy'
import { wholeDays } from '@/features/progress/data/wholeDays'
import { useApp } from '@/page/app/useApp'
import { AveragesSheet } from './AveragesSheet'
import { averageDay } from './averageDay'

// Not there while no whole day of the range has food.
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
