'use client'
import { useSearchParams } from 'next/navigation'
import { type ReactElement, useState } from 'react'
import { localISO } from '@/page/format/days'
import { DayMenu } from './day/DayMenu'
import { goToDay } from './goToDay'
import type { Opened } from './opened'
import { shownDay } from './data/shownDay'
import { TodayCards } from './TodayCards'
import { TodayHeader } from './TodayHeader'
import { TodaySheets } from './TodaySheets'
import { useEditShortcut } from './useEditShortcut'
import { useShownDay } from './data/useShownDay'
import { useWaterShortcut } from './water/useWaterShortcut'
import { WeekStrip } from './week/WeekStrip'

export function Today(): ReactElement {
  const today = localISO()
  const date = shownDay(useSearchParams().get('date'), today)
  const { there, shown } = useShownDay(date)
  const { day, goals } = shown
  const [opened, setOpened] = useState<Opened | null>(null)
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
        onGo={goToDay}
        onOpen={setOpened}
        days={<WeekStrip date={date} today={today} onPick={goToDay} />}
      />
      <TodaySheets date={there} day={day} targets={targets} opened={opened} onClose={() => setOpened(null)} />
    </>
  )
}
