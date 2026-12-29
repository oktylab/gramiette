'use client'
import type { ReactElement } from 'react'
import { Header } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { cap } from '@/page/format/cap'
import type { CalendarView } from './calendarView'
import { TurnButton } from './TurnButton'
import { ARROWS } from './CalendarHeader.const'

interface CalendarHeaderProps {
  view: CalendarView
  canNext: boolean
  onTurn: (by: -1 | 1) => void
}

export function CalendarHeader({ view, canNext, onTurn }: CalendarHeaderProps): ReactElement {
  const { t, fmt } = useApp()
  const { kind, from } = view
  const title = kind === 'year' ? from.slice(0, 4) : fmt.date(from, { month: 'long', year: 'numeric' })
  return (
    <Header
      title={<span className="cal-title">{cap(title)}</span>}
      back={{ label: t('common.today'), to: '/' }}
      right={ARROWS.map(({ by, icon, label }) => (
        <TurnButton key={icon} icon={icon} label={t(label)} disabled={by > 0 && !canNext} onClick={() => onTurn(by)} />
      ))}
    />
  )
}
