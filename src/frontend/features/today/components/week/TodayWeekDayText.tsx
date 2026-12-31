import type { ReactElement } from 'react'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { TODAY_WEEK_NUMBER_LOOKS } from '@/frontend/features/today/config/today'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayWeekDayTextProps {
  name: string
  day: string
  time: keyof typeof TODAY_WEEK_NUMBER_LOOKS
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayWeekDayText({ name, day, time }: TodayWeekDayTextProps): ReactElement {
  return (
    <>
      <span className={time === 'toCome' ? 'opacity-35' : undefined}>{name}</span>
      <b
        className={uiLooks(
          'min-w-[1.75em] rounded-pill px-[0.3em] py-[0.1em] text-center text-[min(1.1875rem,5.6vw)] leading-1.4 font-600 tabular-nums',
          TODAY_WEEK_NUMBER_LOOKS[time],
        )}
      >
        {day}
      </b>
    </>
  )
}
