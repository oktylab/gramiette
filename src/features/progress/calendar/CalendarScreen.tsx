'use client'
import { useSearchParams } from 'next/navigation'
import { type ReactElement, useRef } from 'react'
import { ErrorBox } from '@/components/ui'
import { activities } from '@/contracts/activities'
import { rings } from '@/contracts/rings'
import { useAnswer } from '@/page/api/useAnswer'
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
import { CALENDAR_METRICS, measureOn } from './measures'
import { metricColor } from './metricColor'
import { MonthGrid } from './MonthGrid'

export function CalendarScreen(): ReactElement {
  const { t } = useApp()
  const isWide = useWide()
  const today = localISO()
  const view = viewFrom(useSearchParams(), today)
  const { kind, at, from, to } = view
  const [metric, setMetric] = useStoredChoice('app-calendar-metric', CALENDAR_METRICS, 'energy')
  const { data, error, reload } = useAnswer(rings.list, { query: { from, to } })
  const byDate = new Map(data?.days.map((day) => [day.date, day]))
  const done = useAnswer(activities.list, { query: { from, to } })
  const items = done.data?.items ?? []
  const measure = measureOn(metric, byDate, items)
  const isHere = metric === 'activity' ? !!done.data : !!data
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
      {error && <ErrorBox error={error} onRetry={() => void reload()} t={t} stale={!!data} />}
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
