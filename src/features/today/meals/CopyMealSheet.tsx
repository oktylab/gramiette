'use client'
import { type ReactElement, useState } from 'react'
import { Chips, Sheet, SheetFoot } from '@/components/ui'
import { type CopyInput, diaryEntries, type Entry } from '@/contracts/diaryEntries'
import { addDays, DAYS_A_WEEK } from '@/domain/days'
import type { Meal } from '@/features/today/day/opened'
import { removeEntries } from '@/features/today/entry/removeEntries'
import { ask } from '@/page/api/request'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'

interface CopyMealSheetProps {
  date: string
  meal: Meal
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function CopyMealSheet({ date, meal, onClose }: CopyMealSheetProps): ReactElement {
  const { t, fmt } = useApp()
  const next = Array.from({ length: DAYS_A_WEEK }, (_, i) => addDays(date, i + 1))
  const days = next.filter((day) => day <= localISO())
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useCopyFood(): (copies: CopyInput[], about: string) => Promise<boolean> {
  const { t } = useApp()
  const change = useChange()
  return (copies, about) =>
    change({
      changed: diaryEntries,
      work: () => copyAll(copies),
      done: t('today.copied'),
      about,
      icon: 'copy',
      undo: removeEntries,
    })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function copyAll(copies: CopyInput[]): Promise<Entry[]> {
  const added: Entry[] = []
  for (const body of copies) added.push(...(await ask(diaryEntries.copy, { body })).entries)
  return added
}
