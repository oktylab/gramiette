'use client'
import { type ReactElement, useState } from 'react'
import { Card, ErrorBox, Menu, Skeleton } from '@/components/ui'
import { useHistory } from '@/features/progress/useHistory'
import type { Span } from '@/features/progress/range/range'
import { useReadyEnergy } from '@/features/progress/useReadyEnergy'
import { wholeDays } from '@/features/progress/wholeDays'
import { useApp } from '@/page/app/useApp'
import { AveragesSheet } from './AveragesSheet'
import { FoodFacts } from './FoodFacts'
import { MacroAverages } from './MacroAverages'

export function AveragesCard({ days }: { days: Span }): ReactElement {
  const { t } = useApp()
  const [isOpen, setOpen] = useState(false)
  const { data: history, error, reload } = useHistory(days)
  const energy = useReadyEnergy()
  if (!history)
    return error ? <ErrorBox error={error} onRetry={() => void reload()} t={t} /> : <Skeleton height={260} />

  const title = t('progress.link.averages')
  const logged = history.days.filter((day) => day.logged)
  const menu = logged.length > 0 && (
    <Menu label={title} items={[{ icon: 'chart', label: t('progress.overTime'), onClick: () => setOpen(true) }]} />
  )
  return (
    <Card title={title} action={menu}>
      <MacroAverages days={wholeDays(logged, energy)} />
      {logged.length > 0 && <FoodFacts history={history} />}
      {isOpen && <AveragesSheet onClose={() => setOpen(false)} />}
    </Card>
  )
}
