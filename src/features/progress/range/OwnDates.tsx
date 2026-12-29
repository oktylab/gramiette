'use client'
import type { ReactElement } from 'react'
import { DatePill, Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { Span } from './range'

interface OwnDatesProps extends Span {
  earliest: string | undefined
  latest: string
  onChange: (dates: Span) => void
}

export function OwnDates({ from, to, earliest, latest, onChange }: OwnDatesProps): ReactElement {
  const { t, fmt } = useApp()
  const words = (date: string): string => fmt.date(date, { day: 'numeric', month: 'short', year: 'numeric' })
  const limits = { min: earliest, max: latest, format: words }
  const [first, last] = [t('progress.from'), t('progress.to')]
  return (
    <div className="sect-b mt-4">
      <Row
        title={first}
        value={
          <DatePill
            {...limits}
            label={first}
            value={from}
            onChange={(date) => onChange({ from: date, to: date > to ? date : to })}
          />
        }
      />
      <Row
        title={last}
        value={
          <DatePill
            {...limits}
            label={last}
            value={to}
            onChange={(date) => onChange({ from: date < from ? date : from, to: date })}
          />
        }
      />
    </div>
  )
}
