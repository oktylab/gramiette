import { type ReactElement, useRef } from 'react'
import { UiLater } from '@/frontend/components/ui'
import { useUiWide } from '@/frontend/hooks/ui/useUiWide'
import { TodayStatusLine } from '@/frontend/features/today/components/overview/TodayStatusLine'
import { TodayWeekStrip } from '@/frontend/features/today/components/week/TodayWeekStrip'
import { useTodayDayPages } from '@/frontend/features/today/hooks/useTodayDayPages'
import type { TodayOpen } from '@/frontend/features/today/schemas/todayOpened'
import { todayGoToDay } from '@/frontend/features/today/services/todayGoToDay'
import { TodayDayPages } from './TodayDayPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayCardsProps {
  date: string
  chosen: string
  today: string
  onOpen: TodayOpen
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayCards({ date, chosen, today, onOpen }: TodayCardsProps): ReactElement {
  const box = useRef<HTMLDivElement>(null)
  const { pages, onRoll } = useTodayDayPages(box, date, today)
  const isWide = useUiWide()
  const shared = { pages, onOpen }
  return (
    <div
      ref={box}
      className="@container min-h-[calc(100dvh-var(--spacing-bar)-150px)] overflow-y-clip wide:grid wide:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] wide:items-start wide:gap-20 wide:overflow-clip wide:[overflow-clip-margin:18px]"
    >
      <div>
        <UiLater>
          <TodayStatusLine today={today} />
        </UiLater>
        <TodayDayPages {...shared} ids={['overview']} />
        <TodayWeekStrip date={chosen} today={today} onPick={todayGoToDay} onRoll={onRoll} />
        <TodayDayPages {...shared} ids={isWide ? ['meals'] : ['meals', 'facts', 'note']} />
      </div>
      {isWide && (
        <div>
          <TodayDayPages {...shared} ids={['facts', 'note']} />
        </div>
      )}
    </div>
  )
}
