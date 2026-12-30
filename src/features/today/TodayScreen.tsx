'use client'
import { type ReactElement, useState } from 'react'
import { IconButton } from '@/components/ui'
import type { Opened } from '@/features/today/day/opened'
import { shownDay } from '@/features/today/day/shownDay'
import { useShownDay } from '@/features/today/day/useShownDay'
import { useWaterShortcut } from '@/features/today/facts/useWaterShortcut'
import { TodayCards } from '@/features/today/pager/TodayCards'
import { TodayHeader } from '@/features/today/shell/TodayHeader'
import { TodaySheets } from '@/features/today/shell/TodaySheets'
import { useQuery } from '@/page/address/useQuery'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'

export function TodayScreen(): ReactElement {
  const { t } = useApp()
  const today = localISO()
  const date = shownDay(useQuery().get('date'), today)
  const { there, shown } = useShownDay(date)
  const { day, goals } = shown
  const [opened, setOpened] = useState<Opened | null>(null)
  useWaterShortcut()
  const targets = goals?.current ?? null
  return (
    <>
      <TodayHeader date={date} today={today}>
        <IconButton icon="note" label={t('today.menu.day')} onClick={() => setOpened({ is: 'day' })} />
      </TodayHeader>
      <TodayCards date={there} chosen={date} today={today} onOpen={setOpened} />
      <TodaySheets date={there} day={day} targets={targets} opened={opened} onClose={() => setOpened(null)} />
    </>
  )
}
