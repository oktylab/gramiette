'use client'

import { type ReactElement, useState } from 'react'
import { UiIconButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useAppQuery } from '@/frontend/hooks/app/useAppQuery'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { TodayCards } from '@/frontend/features/today/components/page/TodayCards'
import { TodayHeader } from '@/frontend/features/today/components/page/TodayHeader'
import { TodaySheets } from '@/frontend/features/today/components/page/TodaySheets'
import { useTodayShownDay } from '@/frontend/features/today/hooks/useTodayShownDay'
import { useTodayWaterShortcut } from '@/frontend/features/today/hooks/useTodayWaterShortcut'
import type { TodayOpened } from '@/frontend/features/today/schemas/todayOpened'
import { shownDay } from '@/frontend/features/today/utils/todayShownDay'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayScreenProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayScreen(_props: TodayScreenProps): ReactElement {
  const { t } = useApp()
  const today = clockCalendar.localISO()
  const date = shownDay(useAppQuery().get('date'), today)
  const { there, isWaiting, day, goals } = useTodayShownDay(date)
  const [opened, setOpened] = useState<TodayOpened | null>(null)
  useTodayWaterShortcut()
  return (
    <>
      <TodayHeader date={date} today={today}>
        <UiIconButton icon="note" label={t('today.menu.day')} onClick={() => setOpened({ is: 'day' })} />
      </TodayHeader>
      <TodayCards date={there} chosen={date} today={today} isWaiting={isWaiting} onOpen={setOpened} />
      <TodaySheets date={there} day={day} targets={goals} opened={opened} onClose={() => setOpened(null)} />
    </>
  )
}
