import type { ReactElement, ReactNode } from 'react'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { UiRowPart } from './UiRowPart'
import { UiRowText } from './UiRowText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiRowPairProps {
  title: ReactNode
  subtitle?: ReactNode
  value: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiRowPair({ title, subtitle, value }: UiRowPairProps): ReactElement {
  const words = <UiRowText title={title} subtitle={subtitle} />
  if (value === null) return words
  const isPlain = !subtitle && typeof title === 'string'
  return (
    <span
      className={uiLooks(
        'flex min-w-0 flex-[1_1_var(--pair,auto)] flex-wrap items-center justify-between gap-x-14 gap-y-2 *:max-w-full',
        isPlain ? '*:first:shrink-0' : '[--words:min-content]',
      )}
    >
      {words}
      <UiRowPart look="facing">{value}</UiRowPart>
    </span>
  )
}
