'use client'
import { type ReactElement, useState } from 'react'
import { Sheet } from '@/components/ui/sheet/Sheet'
import { SheetFoot } from '@/components/ui/sheet/SheetFoot'
import { useApp } from '@/page/app/useApp'
import { Calendar } from './Calendar'
import type { Limits } from './limits'

interface Span {
  from: string
  to: string
}

interface SpanSheetProps extends Limits {
  value: Span
  label: string
  onChange: (span: Span) => void
  onClose: () => void
}

// A first and a last day in one calendar: a tap sets the one that is lit, and lights the other.
export function SpanSheet({ value, label, min, max, onChange, onClose }: SpanSheetProps): ReactElement {
  const { t, fmt } = useApp()
  const [span, setSpan] = useState(value)
  const [isLast, setLast] = useState(false)
  const { from, to } = span
  function take(date: string): void {
    if (!isLast) setSpan({ from: date, to: date > to ? date : to })
    else setSpan(date < from ? { from: date, to: from } : { from, to: date })
    setLast(!isLast)
  }
  function done(): void {
    onClose()
    onChange(span)
  }
  return (
    <Sheet open onClose={onClose} title={label}>
      <div className="when-ends">
        {([false, true] as const).map((last) => (
          <button key={String(last)} type="button" aria-pressed={last === isLast} onClick={() => setLast(last)}>
            <span>{t(last ? 'common.to' : 'common.from')}</span>
            <b className="num">{fmt.date(last ? to : from, { day: 'numeric', month: 'short', year: 'numeric' })}</b>
          </button>
        ))}
      </div>
      <Calendar {...{ from, to, min, max }} onTake={take} />
      <SheetFoot label={t('common.done')} onGo={done} />
    </Sheet>
  )
}
