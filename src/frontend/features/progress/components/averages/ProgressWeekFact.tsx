import { useSuspenseQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { addDays } from '@/shared/utils/days'
import { round10 } from '@/shared/utils/numbers'
import { useProgressHistory } from '@/frontend/features/progress/hooks/useProgressHistory'
import { lastDays } from '@/frontend/features/progress/utils/range/progressRange'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { progressWeekBalance } from '@/frontend/features/progress/utils/range/progressWeekBalance'
import { diaryQueries } from '@/frontend/queries/diaryQueries'
import { ProgressFact } from './ProgressFact'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressWeekFactProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressWeekFact(_props: ProgressWeekFactProps): ReactElement | null {
  const { t, fmt, user } = useApp()
  const today = clockCalendar.localISO()
  const lately = useProgressHistory(lastDays(7, addDays(today, -1)))
  const { items } = useSuspenseQuery(diaryQueries.days({ from: addDays(today, -7), to: today })).data
  const statusOn = new Map(items.map(({ date, status }) => [date, status]))
  const week = lately.days.map((day) => ({
    ...day,
    energy: day.food.energy,
    target: day.targets?.energy,
    status: statusOn.get(day.date),
  }))
  const { lowDayShare } = energyConfig(user.settings.energyModel)
  const balance = progressWeekBalance(week, today, user.settings.weekStart, lowDayShare)
  if (!balance) return null

  const off = round10(balance.kcal)
  const text = (): string => {
    if (Math.abs(off) < 50) return t('progress.balance.on')
    return t(off < 0 ? 'progress.balance.under' : 'progress.balance.over', { v: fmt.energy(Math.abs(off)) })
  }
  return <ProgressFact name={t('progress.thisWeek')}>{text()}</ProgressFact>
}
