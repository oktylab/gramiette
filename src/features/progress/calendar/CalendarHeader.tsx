'use client'
import type { ReactElement } from 'react'
import { Header, Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { cap } from '@/page/format/cap'
import type { CalendarView } from './calendarView'

const ARROWS = [
  { by: -1, icon: 'chevronLeft', label: 'progress.cal.prev' },
  { by: 1, icon: 'chevronRight', label: 'progress.cal.next' },
] as const

interface CalendarHeaderProps {
  view: CalendarView
  canNext: boolean
  onTurn: (by: -1 | 1) => void
}

export function CalendarHeader({ view, canNext, onTurn }: CalendarHeaderProps): ReactElement {
  const { t, fmt } = useApp()
  const { kind, from } = view
  const title = kind === 'year' ? from.slice(0, 4) : fmt.date(from, { month: 'long', year: 'numeric' })
  const arrow = ({ by, icon, label }: (typeof ARROWS)[number]): ReactElement => (
    <button
      key={icon}
      type="button"
      className="iconbtn"
      aria-label={t(label)}
      disabled={by > 0 && !canNext}
      onClick={() => onTurn(by)}
    >
      <Icon name={icon} />
    </button>
  )
  return (
    <Header
      title={<span className="cal-title">{cap(title)}</span>}
      back={{ label: t('common.today'), to: '/' }}
      right={ARROWS.map(arrow)}
    />
  )
}
