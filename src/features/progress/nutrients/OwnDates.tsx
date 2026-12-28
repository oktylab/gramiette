'use client'
import type { ReactElement } from 'react'
import { DatePill } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface OwnDatesProps {
  from: string
  to: string
  latest: string
  onChange: (dates: { from: string; to: string }) => void
}

export function OwnDates({ from, to, latest, onChange }: OwnDatesProps): ReactElement {
  const { t, fmt } = useApp()
  const short = (date: string): string => fmt.date(date, { day: 'numeric', month: 'short', year: 'numeric' })
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <DatePill
        value={from}
        onChange={(date) => onChange({ from: date <= to ? date : to, to })}
        label={t('progress.from')}
        max={to}
        format={short}
      />
      <DatePill
        value={to}
        onChange={(date) => onChange({ from: date < from ? date : from, to: date })}
        label={t('progress.to')}
        max={latest}
        format={short}
      />
    </div>
  )
}
