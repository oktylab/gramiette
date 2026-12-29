'use client'
import { type ReactElement, useState } from 'react'
import { CheckRow, Icon, Sheet } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { Fmt } from '@/page/format/format'
import { OwnDates } from './OwnDates'
import type { Range, Span } from './range'
import type { ChosenRange } from './useRange'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The days that the charts show, in words. Not there while nothing else could be chosen.
export function RangePicker({ range }: { range: ChosenRange | null }): ReactElement | null {
  const { t, fmt } = useApp()
  const [isOpen, setOpen] = useState(false)
  if (!range?.offered.length) return null
  const { offered, facts, days } = range
  const choose = (one: Range): void => {
    range.choose(one)
    if (one !== 'own') setOpen(false)
  }
  const words = (span: Span): string => {
    const [from, to] = spanDates(span, fmt)
    return from === to ? to : t('progress.range.span', { from, to })
  }
  const now = range.range === 'own' ? words(days) : t(`progress.range.${range.range}`)
  return (
    <>
      <button type="button" className="chip" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {now}
        <Icon name="chevronDown" className="text-label-2" />
      </button>
      <Sheet open={isOpen} onClose={() => setOpen(false)} title={t('progress.range')}>
        <div className="sect-b">
          {offered.map((one) => (
            <CheckRow
              key={one}
              title={t(`progress.range.${one}`)}
              subtitle={words(range.shownOf(one))}
              isChosen={one === range.range}
              onChoose={() => choose(one)}
            />
          ))}
        </div>
        {range.range === 'own' && (
          <OwnDates {...days} earliest={facts.first ?? undefined} latest={facts.today} onChange={range.chooseDates} />
        )}
      </Sheet>
    </>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Its first and last day, with the years when there are two.
function spanDates({ from, to }: Span, fmt: Fmt): [from: string, to: string] {
  const isOneYear = from.slice(0, 4) === to.slice(0, 4)
  const day = (date: string): string =>
    fmt.date(date, { day: 'numeric', month: 'short', ...(isOneYear ? {} : { year: 'numeric' }) })
  return [day(from), day(to)]
}
