'use client'
import { useSearchParams } from 'next/navigation'
import { type ReactElement, useState } from 'react'
import { addDays } from '@/domain/days'
import { localISO } from '@/page/format/days'
import { setAddress } from '@/page/gestures/pages/address'
import { DayMenu } from './DayMenu'
import type { Opened } from './opened'
import { shownDay } from './shownDay'
import { TodayCards } from './TodayCards'
import { TodayHeader } from './TodayHeader'
import { TodaySheets } from './TodaySheets'
import { useDay } from './useDay'
import { useDayThere } from './useDayThere'
import { useEditShortcut } from './useEditShortcut'
import { useHealthCopy } from './useHealthCopy'
import { useWaterShortcut } from './useWaterShortcut'
import { WeekStrip } from './week/WeekStrip'

const goTo = (date: string): void => setAddress(date === localISO() ? '/' : `/?date=${date}`)

export function Today(): ReactElement {
  const today = localISO()
  const date = shownDay(useSearchParams().get('date'), today)
  const there = useDayThere(date)
  const shown = useDay(there)
  const { day, goals } = shown
  const { day: before } = useDay(day ? addDays(there, -1) : null)
  const [opened, setOpened] = useState<Opened | null>(null)
  useHealthCopy(day)
  useHealthCopy(before)
  useWaterShortcut()
  useEditShortcut(setOpened)
  const targets = goals?.current ?? null
  return (
    <>
      <TodayHeader date={date} today={today}>
        <DayMenu day={day} targets={targets} onOpen={setOpened} />
      </TodayHeader>
      <TodayCards
        date={there}
        today={today}
        shown={shown}
        onGo={goTo}
        onOpen={setOpened}
        days={<WeekStrip date={date} today={today} onPick={goTo} />}
      />
      <TodaySheets date={there} day={day} targets={targets} opened={opened} onClose={() => setOpened(null)} />
    </>
  )
}
