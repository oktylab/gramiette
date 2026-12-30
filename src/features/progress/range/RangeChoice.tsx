'use client'
import { type ReactElement, useEffect, useState } from 'react'
import { CheckRow, Sheet, SpanSheet } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { Range } from './range'
import { RangeButton } from './RangeButton'
import { spanWords } from './spanWords'
import { useRange } from './useRange'
import { useWanted } from './useWanted'

export interface RangeChoiceProps {
  /** one that the page was opened for, beside the others */
  day?: { date: string; isShown: boolean; show: (isShown: boolean) => void } | null
}

// The days that the page shows, in words. Not there while nothing else could be chosen.
export function RangeChoice({ day }: RangeChoiceProps): ReactElement | null {
  const { t, fmt } = useApp()
  const range = useRange()
  const { remember } = useWanted()
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `remember` stays the same
  useEffect(() => remember(range.range), [range.range])
  const [isOpen, setOpen] = useState(false)
  const [asksDates, setAsksDates] = useState(false)
  if (!range.offered.length) return null
  const { offered, facts, days } = range
  const choose = (one: Range): void => {
    if (one === 'own') return setAsksDates(true)
    range.choose(one)
    day?.show(false)
    setOpen(false)
  }
  const single = day && fmt.date(day.date, { day: 'numeric', month: 'short' })
  const chosen = day?.isShown ? null : range.range
  function showDay(): void {
    day?.show(true)
    setOpen(false)
  }
  return (
    <>
      <RangeButton range={chosen} own={days} day={day?.date} onOpen={() => setOpen(true)} />
      <Sheet open={isOpen} onClose={() => setOpen(false)} title={t('progress.range')}>
        <div className="sect-b">
          {day && <CheckRow title={single} isChosen={day.isShown} onChoose={showDay} />}
          {offered.map((one) => (
            <CheckRow
              key={one}
              title={t(`progress.range.${one}`)}
              subtitle={spanWords(range.shownOf(one), fmt, t)}
              isChosen={one === chosen}
              onChoose={() => choose(one)}
            />
          ))}
        </div>
        {asksDates && (
          <SpanSheet
            value={days}
            label={t('progress.range.own')}
            min={facts.first ?? undefined}
            max={facts.today}
            onClose={() => setAsksDates(false)}
            onChange={(span) => {
              range.chooseDates(span)
              range.choose('own')
              day?.show(false)
              setOpen(false)
            }}
          />
        )}
      </Sheet>
    </>
  )
}
