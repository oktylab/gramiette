import type { ReactElement } from 'react'
import Skeleton from 'react-loading-skeleton'
import { TODAY_FACT_LOOK } from '@/frontend/features/today/config/today'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { TodayFactsFrame } from './TodayFactsFrame'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayFactsWaitingProps {
  date: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayFactsWaiting({ date }: TodayFactsWaitingProps): ReactElement {
  const rows = date === clockCalendar.localISO() ? ['5em', '4em', '6em'] : ['5em', '4em']
  return (
    <TodayFactsFrame title={<Skeleton width="6em" />}>
      {rows.map((width) => (
        <div key={width} className={TODAY_FACT_LOOK}>
          <Skeleton
            width={44}
            height={44}
            borderRadius="var(--radius-tile)"
            containerClassName="flex-none leading-none"
          />
          <Skeleton width={width} />
        </div>
      ))}
    </TodayFactsFrame>
  )
}
