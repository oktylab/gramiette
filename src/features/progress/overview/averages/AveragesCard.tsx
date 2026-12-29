'use client'
import { type ReactElement, useState } from 'react'
import { Card, ErrorBox, Menu, Skeleton } from '@/components/ui'
import { useFoodPeriod } from '@/features/progress/overview/useFoodPeriod'
import { useHeldHistory } from '@/features/progress/overview/useHeldHistory'
import { useReadyEnergy } from '@/features/progress/useReadyEnergy'
import { wholeDays } from '@/features/progress/wholeDays'
import { useApp } from '@/page/app/useApp'
import { AveragesSheet } from './AveragesSheet'
import { FoodFacts } from './FoodFacts'
import { MacroAverages } from './MacroAverages'

export function AveragesCard(): ReactElement {
  const { t } = useApp()
  // chosen on the Energy card, for both
  const [period] = useFoodPeriod()
  const [isOpen, setOpen] = useState(false)
  const { data: history, error, reload } = useHeldHistory(Number(period))
  const energy = useReadyEnergy()
  if (!history)
    return error ? <ErrorBox error={error} onRetry={() => void reload()} t={t} /> : <Skeleton height={260} />

  const title = t('progress.link.averages')
  const logged = history.days.filter((day) => day.logged)
  const menu = (
    <Menu label={title} items={[{ icon: 'chart', label: t('progress.overTime'), onClick: () => setOpen(true) }]} />
  )
  return (
    <Card title={title} info={<span className="small muted">{t(`progress.last.${period}`)}</span>} action={menu}>
      <MacroAverages days={wholeDays(logged, energy)} />
      <FoodFacts history={history} />
      {isOpen && <AveragesSheet onClose={() => setOpen(false)} />}
    </Card>
  )
}
