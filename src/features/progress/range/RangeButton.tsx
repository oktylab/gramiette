import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { type Range, type Span, spanWords } from './range'

interface RangeButtonProps {
  range: Range | null
  own: Span | null
  day?: string | undefined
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
