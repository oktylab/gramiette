import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { Range, Span } from './range'
import { spanWords } from './spanWords'

interface RangeButtonProps {
  /** null while only one day is shown */
  range: Range | null
  /** the dates of a range that has no name */
  own: Span | null
  day?: string | undefined
  /** without it the button is only shown: its choices are still being read */
  onOpen?: () => void
}

export function RangeButton({ range, own, day, onOpen }: RangeButtonProps): ReactElement {
  const { t, fmt } = useApp()
  const single = day && fmt.date(day, { day: 'numeric', month: 'short' })
  const name = range === 'own' && own ? spanWords(own, fmt, t) : range && t(`progress.range.${range}`)
  return (
    <button type="button" className="val" aria-haspopup="dialog" onClick={onOpen}>
      {name ?? single}
      <Icon name="chevronDown" />
    </button>
  )
}
