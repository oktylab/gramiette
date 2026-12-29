'use client'
import { type ReactElement, useState } from 'react'
import { CheckRow, Icon, Sheet } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { OwnDates } from './OwnDates'
import type { Range, Span } from './range'
import type { ChosenRange } from './useRange'
import { spanDates } from './spanDates'

interface RangePickerProps {
  range: ChosenRange | null
  /** one that the page was opened for, beside the others */
  day?: { date: string; isShown: boolean; show: (isShown: boolean) => void } | null
}

// The days that the page shows, in words. Not there while nothing else could be chosen.
export function RangePicker({ range, day }: RangePickerProps): ReactElement | null {
  const { t, fmt } = useApp()
  const [isOpen, setOpen] = useState(false)
  if (!range?.offered.length) return null
  const { offered, facts, days } = range
  const choose = (one: Range): void => {
    range.choose(one)
    day?.show(false)
    if (one !== 'own') setOpen(false)
  }
  const words = (span: Span): string => {
    const [from, to] = spanDates(span, fmt)
    return from === to ? to : t('progress.range.span', { from, to })
  }
  const single = day && fmt.date(day.date, { day: 'numeric', month: 'short' })
  const chosen = day?.isShown ? null : range.range
  const now = chosen === 'own' ? words(days) : chosen && t(`progress.range.${chosen}`)
  function showDay(): void {
    day?.show(true)
    setOpen(false)
  }
  return (
    <>
      <button type="button" className="chip" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {now ?? single}
        <Icon name="chevronDown" className="text-label-2" />
      </button>
      <Sheet open={isOpen} onClose={() => setOpen(false)} title={t('progress.range')}>
        <div className="sect-b">
          {day && <CheckRow title={single} isChosen={day.isShown} onChoose={showDay} />}
          {offered.map((one) => (
            <CheckRow
              key={one}
              title={t(`progress.range.${one}`)}
              subtitle={words(range.shownOf(one))}
              isChosen={one === chosen}
              onChoose={() => choose(one)}
            />
          ))}
        </div>
        {chosen === 'own' && (
          <OwnDates {...days} earliest={facts.first ?? undefined} latest={facts.today} onChange={range.chooseDates} />
        )}
      </Sheet>
    </>
  )
}
