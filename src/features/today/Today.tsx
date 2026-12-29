'use client'
import { useSearchParams } from 'next/navigation'
import { type ReactElement, useState } from 'react'
import { localISO } from '@/page/format/days'
import { DayMenu } from './day/DayMenu'
import type { Opened } from './opened'
import { shownDay } from './data/shownDay'
import { TodayCards } from './TodayCards'
import { TodayHeader } from './TodayHeader'
import { TodaySheets } from './TodaySheets'
import { useShownDay } from './data/useShownDay'
import { useWaterShortcut } from './water/useWaterShortcut'

export function Today(): ReactElement {
  const today = localISO()
  const date = shownDay(useSearchParams().get('date'), today)
  const { there, shown } = useShownDay(date)
  const { day, goals } = shown
  const [opened, setOpened] = useState<Opened | null>(null)
  useWaterShortcut()
  const targets = goals?.current ?? null
  return (
    <>
      <TodayHeader date={date} today={today}>
        <DayMenu day={day} targets={targets} onOpen={setOpened} />
      </TodayHeader>
      <TodayCards date={there} chosen={date} today={today} onOpen={setOpened} />
      <TodaySheets date={there} day={day} targets={targets} opened={opened} onClose={() => setOpened(null)} />
    </>
  )
}
