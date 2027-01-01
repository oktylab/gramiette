import type { ReactElement } from 'react'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import Skeleton from 'react-loading-skeleton'
import { TODAY_WEEK_NUMBER_LOOKS } from '@/frontend/features/today/config/today'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayWeekDayTextProps {
  name: string
  day: string
  time: keyof typeof TODAY_WEEK_NUMBER_LOOKS
  isWaiting: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayWeekDayText({ name, day, time, isWaiting }: TodayWeekDayTextProps): ReactElement {
  return (
    <>
      <span aria-hidden={isWaiting || undefined} className={!isWaiting && time === 'toCome' ? 'opacity-35' : undefined}>
        {isWaiting ? <Skeleton width={time === 'today' ? '2.6em' : '1.1em'} /> : name}
      </span>
      <b
        aria-hidden={isWaiting || undefined}
        className={uiLooks(
          'min-w-[1.75em] rounded-pill px-[0.3em] py-[0.1em] text-center text-[min(1.1875rem,5.6vw)] leading-1.4 font-600 tabular-nums',
          !isWaiting && TODAY_WEEK_NUMBER_LOOKS[time],
        )}
      >
        {isWaiting ? <Skeleton width="1.15em" /> : day}
      </b>
    </>
  )
}
