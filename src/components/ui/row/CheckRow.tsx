import type { ReactElement, ReactNode } from 'react'
import { Icon } from '@/components/ui/icon/Icon'
import { RowText } from './RowText'

interface CheckRowProps {
  /** a flag or an icon in front */
  sign?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  value?: ReactNode
  isChosen: boolean
  onChoose: () => void
}

// One of several rows to choose from.
export function CheckRow({ sign, title, subtitle, value, isChosen, onChoose }: CheckRowProps): ReactElement {
  return (
    <button type="button" className="lrow tap" aria-pressed={isChosen} onClick={onChoose}>
      {sign}
      <RowText title={title} subtitle={subtitle} />
      {value && <span className="lrow-v num">{value}</span>}
      <span className="tick">{isChosen && <Icon name="check" />}</span>
    </button>
  )
}
