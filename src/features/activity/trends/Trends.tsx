'use client'
import { type ReactElement, useState } from 'react'
import { useWay } from '@/components/activity'
import { Segmented } from '@/components/ui'
import type { ActivityLine } from '@/contracts/activities'
import { Graph } from '@/features/activity/route/Graph'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { bucketsOf, type Span, SPANS } from './spans'
import { trendLines } from './trendLines'

// How much of one kind was done over the months, a graph for each thing it has.
export function Trends({ list }: { list: ActivityLine[] }): ReactElement {
  const { t, fmt } = useApp()
  const way = useWay()
  const [span, setSpan] = useState<Span>('quarter')
  const [read, setRead] = useState<{ key: string; at: number } | null>(null)
  const today = localISO()
  const [weeks, months] = SPANS.map((one) => bucketsOf(list, one, fmt.weekOf(today), today))
  const lines = trendLines((span === 'year' ? months : weeks) ?? [], span, { t, fmt, way })
  // a year of one month is one dot
  const hasYear = (months?.length ?? 0) > 1

  function choose(next: Span): void {
    setSpan(next)
    setRead(null)
  }

  return (
    <>
      {hasYear && (
        <div className="act-span">
          <Segmented
            label={t('act.trend.span')}
            value={span}
            onChange={choose}
            options={SPANS.map((value) => ({ value, label: t(`act.trend.${value}`) }))}
          />
        </div>
      )}
      {lines.map((line) => (
        <section key={line.key} className="act-hill">
          <h2>{line.name}</h2>
          <Graph
            line={line}
            at={read?.key === line.key ? read.at : null}
            onAt={(at) => setRead({ key: line.key, at })}
            label={line.name}
          />
        </section>
      ))}
    </>
  )
}
