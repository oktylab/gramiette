'use client'
import { useSearchParams } from 'next/navigation'
import { type ReactElement, useRef } from 'react'
import { ErrorBox } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { useWide } from '@/page/app/useWide'
import { localISO } from '@/page/format/days'
import { setAddress } from '@/page/gestures/pages/address'
import { useSwipeNav } from '@/page/gestures/useSwipeNav'
import { useStoredChoice } from '@/page/storage/useStoredChoice'
import { CalendarControls } from './CalendarControls'
import { CalendarDayCard } from './CalendarDayCard'
import { CalendarHeader } from './CalendarHeader'
import { CalendarYear } from './CalendarYear'
import { addressOf, canTurnOn, turned, viewFrom } from './calendarView'
import { CALENDAR_METRICS } from './metric/measures'
import { metricColor } from './metric/metricColor'
import { useMeasured } from './metric/useMeasured'
import { MonthGrid } from './MonthGrid'

export function CalendarScreen(): ReactElement {
  const { t } = useApp()
  const isWide = useWide()
  const today = localISO()
  const view = viewFrom(useSearchParams(), today)
  const { kind, at, from, to } = view
  const [metric, setMetric] = useStoredChoice('app-calendar-metric', CALENDAR_METRICS, 'energy')
  const { byDate, items, measure, isHere, hasFood, error, reload } = useMeasured({ from, to }, metric)
  const pager = useRef<HTMLDivElement>(null)

  const go = (toKind: typeof kind, date: string, picked?: string): void => setAddress(addressOf(toKind, date, picked))
  const turn = (by: -1 | 1): void => go(kind, turned(view, by))
  const canNext = canTurnOn(view, today)
  useSwipeNav(pager, { onPrev: () => turn(-1), onNext: () => turn(1), canNext })

  const isNow = today >= from && today <= to
  const openDay = view.picked ?? (kind === 'month' && isWide && isNow ? today : null)
  return (
    <>
      <CalendarHeader view={view} canNext={canNext} onTurn={turn} />
      <CalendarControls
        kind={kind}
        onKind={(next) => go(next, next === 'month' && isNow ? today : at)}
        metric={metric}
        onMetric={setMetric}
        onToday={isNow ? undefined : () => go(kind, today)}
      />
      {error && <ErrorBox error={error} onRetry={reload} t={t} stale={hasFood} />}
      <div ref={pager}>
        {kind === 'year' ? (
          <CalendarYear
            year={Number(at.slice(0, 4))}
            measure={isHere ? measure : undefined}
            onMonth={(d) => go('month', d)}
          />
        ) : (
          <div className="cols">
            <div className="col">
              <MonthGrid
                month={at}
                color={metricColor(metric)}
                measure={measure}
                selected={openDay}
                onSelect={(date) => go('month', at, date)}
              />
            </div>
            <div className="col">
              {openDay && (
                <CalendarDayCard
                  key={openDay}
                  date={openDay}
                  day={byDate.get(openDay)}
                  items={items.filter(({ date }) => date === openDay)}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </>
  )
}
