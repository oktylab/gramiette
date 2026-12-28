'use client'
import { useSearchParams } from 'next/navigation'
import { type ReactElement, useState } from 'react'
import { addDays } from '@/domain/days'
import { localISO } from '@/page/format/days'
import { setAddress } from '@/page/gestures/address'
import { DayMenu } from './DayMenu'
import type { Opened } from './opened'
import { shownDay } from './shownDay'
import { TodayCards } from './TodayCards'
import { TodayHeader } from './TodayHeader'
import { TodaySheets } from './TodaySheets'
import { useDay } from './useDay'
import { useEditShortcut } from './useEditShortcut'
import { useHealthCopy } from './useHealthCopy'
import { useWaterShortcut } from './useWaterShortcut'

const goTo = (date: string): void => setAddress(date === localISO() ? '/' : `/?date=${date}`)

export function Today(): ReactElement {
  const today = localISO()
  const date = shownDay(useSearchParams().get('date'), today)
  const shown = useDay(date)
  const { day, goals } = shown
  const { day: before } = useDay(day ? addDays(date, -1) : null)
  const [opened, setOpened] = useState<Opened | null>(null)
  useHealthCopy(day)
  useHealthCopy(before)
  useWaterShortcut()
  useEditShortcut(setOpened)
  const targets = goals?.current ?? null
  return (
    <>
      <TodayHeader date={date} today={today} onToday={() => goTo(today)}>
        <DayMenu date={date} day={day} before={before} targets={targets} onOpen={setOpened} />
      </TodayHeader>
      <TodayCards date={date} today={today} shown={shown} before={before} onGo={goTo} onOpen={setOpened} />
      <TodaySheets date={date} day={day} targets={targets} opened={opened} onClose={() => setOpened(null)} />
    </>
  )
}
