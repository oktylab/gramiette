'use client'
import type { ReactElement } from 'react'
import { energyConfig } from '@/config/settings/energy'
import { days } from '@/contracts/days'
import { addDays, DAYS_A_WEEK } from '@/domain/days'
import { lastDays } from '@/features/progress/range/range'
import { useHistory } from '@/features/progress/useHistory'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { weekBalance } from '@/rules/energy/weekBalance'
import { round10 } from '@/rules/energy/propose'

// kcal over the whole week: closer than this to the target is on it.
const ON_TARGET = 50

// Each day against its own target: a training day has another one than a rest day.
export function WeekFact(): ReactElement | null {
  const { t, fmt, user } = useApp()
  // From the first day of the week to yesterday is never more than seven days.
  const today = localISO()
  const { data } = useHistory(lastDays(DAYS_A_WEEK, addDays(today, -1)))
  const said = useAnswer(days.list, { query: { from: addDays(today, -DAYS_A_WEEK), to: today } }).data
  if (!data || !said) return null
  const statusOn = new Map(said.items.map(({ date, status }) => [date, status]))
  const week = data.days.map((day) => ({
    ...day,
    energy: day.food.energy,
    target: day.targets?.energy,
    status: statusOn.get(day.date),
  }))
  const { lowDayShare } = energyConfig(user.settings.energyModel)
  const balance = weekBalance(week, today, user.settings.weekStart, lowDayShare)
  if (!balance) return null

  const off = round10(balance.kcal)
  const text = (): string => {
    if (Math.abs(off) < ON_TARGET) return t('progress.balance.on')
    return t(off < 0 ? 'progress.balance.under' : 'progress.balance.over', { v: fmt.energy(Math.abs(off)) })
  }
  return (
    <div>
      <dt>{t('progress.thisWeek')}</dt>
      <dd className="num">{text()}</dd>
    </div>
  )
}
