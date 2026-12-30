import type { ReactElement } from 'react'
import { LeastText } from '@/components/food/row/LeastText'
import type { NutrientCode } from '@/domain/nutrients'
import { type Eaten, isUnknown } from './eaten'

interface EatenAmountProps {
  eaten: Eaten
  code: NutrientCode
  show: (value: number) => string
  /** the words around it */
  within?: (text: string) => string
}

// "803", "803+" or "?".
export function EatenAmount({ eaten, code, show, within }: EatenAmountProps): ReactElement {
  const isLeast = eaten.flags[code] === 'partial'
  return (
    <LeastText
      text={isUnknown(eaten, code) ? '?' : show(eaten.totals[code] ?? 0)}
      isLeast={isLeast && !isUnknown(eaten, code)}
      {...(within && { within })}
    />
  )
}
