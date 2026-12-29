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
  const pill = (label: string, value: string, change: (date: string) => Span): ReactElement => (
    <DatePill
      label={label}
      value={value}
      min={earliest}
      max={latest}
      format={words}
      onChange={(date) => onChange(change(date))}
    />
  )
  const [first, last] = [t('progress.from'), t('progress.to')]
  return (
    <div className="sect-b mt-4">
      <Row title={first} value={pill(first, from, (date) => ({ from: date, to: date > to ? date : to }))} />
      <Row title={last} value={pill(last, to, (date) => ({ from: date < from ? date : from, to: date }))} />
    </div>
  )
}
