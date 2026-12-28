'use client'
import { type ReactElement, useState } from 'react'
import { Card, Menu } from '@/components/ui'
import { progressLayout } from '@/config/progressLayout'
import { NotYetCard } from '@/features/progress/overview/NotYetCard'
import { FOOD_PERIODS, useFoodPeriod } from '@/features/progress/overview/useFoodPeriod'
import { useHeldHistory } from '@/features/progress/overview/useHeldHistory'
import { Periods } from '@/features/progress/Periods'
import { useReadyEnergy } from '@/features/progress/useReadyEnergy'
import { wholeDays } from '@/features/progress/wholeDays'
import { useApp } from '@/page/app/useApp'
import { AveragesSheet } from './AveragesSheet'
import { FoodFacts } from './FoodFacts'
import { MacroAverages } from './MacroAverages'

export function AveragesCard(): ReactElement | null {
  const { t, user } = useApp()
  const [period, setPeriod] = useFoodPeriod()
  const [isOpen, setOpen] = useState(false)
  const history = useHeldHistory(Number(period))
  const energy = useReadyEnergy()
  if (!history) return null

  const title = t('progress.link.averages')
  // The Energy card has the period for both; without that card it is chosen here.
  const isAlone = !progressLayout(user.settings.stats).shown.includes('energy')
  const periods = <Periods value={period} onChange={setPeriod} options={FOOD_PERIODS} />
  const logged = history.days.filter((day) => day.logged)
  if (!logged.length) return isAlone && period !== '30' ? <NotYetCard title={title}>{periods}</NotYetCard> : null

  const menu = (
    <Menu label={title} items={[{ icon: 'chart', label: t('progress.overTime'), onClick: () => setOpen(true) }]} />
  )
  return (
    <Card
      title={title}
      info={!isAlone && <span className="small muted">{t(`progress.last.${period}`)}</span>}
      action={menu}
    >
      {isAlone && periods}
      <MacroAverages days={wholeDays(logged, energy)} />
      <FoodFacts history={history} />
      {isOpen && <AveragesSheet onClose={() => setOpen(false)} />}
    </Card>
  )
}
