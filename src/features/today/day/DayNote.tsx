'use client'
import type { ReactElement } from 'react'
import { diary } from '@/contracts/diary'
import type { Open } from '@/features/today/opened'
import { useData } from '@/page/api/useData'

// Only on a day that has one.
export function DayNote({ date, onOpen }: { date: string; onOpen: Open }): ReactElement | null {
  const { note } = useData(diary.day, { params: { date } }).day
  if (!note) return null
  return (
    <button type="button" className="card tap day-note" onClick={() => onOpen({ is: 'day' })}>
      {note}
    </button>
  )
}
