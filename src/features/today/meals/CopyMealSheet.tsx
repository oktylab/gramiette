'use client'
import { type ReactElement, useState } from 'react'
import { Chips, Sheet, SheetFoot } from '@/components/ui'
import { addDays } from '@/domain/days'
import { useApp } from '@/page/app/useApp'
import { DAYS_AHEAD, localISO } from '@/page/format/days'
import type { Meal } from '@/features/today/opened'
import { lastDay } from '@/features/today/data/shownDay'
import { useCopyFood } from './useCopyFood'

interface CopyMealSheetProps {
  date: string
  meal: Meal
  onClose: () => void
}

export function CopyMealSheet({ date, meal, onClose }: CopyMealSheetProps): ReactElement {
  const { t, fmt } = useApp()
  const next = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(date, i + 1))
  const days = next.filter((day) => day <= lastDay(localISO()))
  const [picked, setPicked] = useState(days.slice(0, 1))
  const [isBusy, setBusy] = useState(false)
  const toggle = (day: string): void =>
    setPicked(picked.includes(day) ? picked.filter((other) => other !== day) : [...picked, day])
  const copyFood = useCopyFood()
  async function copy(): Promise<void> {
    setBusy(true)
    const isDone = await copyFood(
      picked.map((toDate) => ({ fromDate: date, toDate, fromMeal: meal.id, toMeal: meal.id })),
      meal.name,
    )
    setBusy(false)
    if (isDone) onClose()
  }
  return (
    <Sheet open onClose={onClose} title={t('today.meal.copyTo')}>
      <Chips
        wrap
        value={picked}
        onChange={toggle}
        options={days.map((day) => ({ value: day, label: fmt.date(day, { weekday: 'short', day: 'numeric' }) }))}
      />
      <SheetFoot label={t('today.meal.copyGo')} isOff={isBusy || !picked.length} onGo={copy} />
    </Sheet>
  )
}
