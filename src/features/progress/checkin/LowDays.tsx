'use client'
import type { ReactElement } from 'react'
import { RowText, Section } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import type { DayStatus } from '@/domain/dayInfo'
import { useApp } from '@/page/app/useApp'
import { cap } from '@/page/format/cap'

const ANSWERS = [
  { word: 'common.yes', status: 'complete' },
  { word: 'common.no', status: 'partial' },
] as const

interface LowDaysProps {
  days: ReadyEnergy['lowDays']
  onMark: (date: string, status: DayStatus) => Promise<unknown>
}

// Days with much less than usual: only the person knows whether that was everything.
export function LowDays({ days, onMark }: LowDaysProps): ReactElement | null {
  const { t, fmt } = useApp()
  if (!days.length) return null
  return (
    <Section title={t('progress.low.ask')}>
      {days.map(({ date, kcal }) => {
        const day = cap(fmt.date(date, { weekday: 'short', day: 'numeric', month: 'short' }))
        return (
          <div key={date} className="lrow">
            <RowText title={day} subtitle={<span className="num">{fmt.energy(kcal)}</span>} />
            {ANSWERS.map(({ word, status }) => (
              <button
                key={status}
                type="button"
                className="btn xs"
                aria-label={`${day}, ${t(word)}`}
                onClick={() => void onMark(date, status)}
              >
                {t(word)}
              </button>
            ))}
          </div>
        )
      })}
    </Section>
  )
}
