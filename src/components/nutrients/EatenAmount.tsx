import type { ReactElement } from 'react'
import type { NutrientCode } from '@/domain/nutrients'
import { type Eaten, isUnknown } from './eaten'
import { LeastText } from './LeastText'

interface EatenAmountProps {
  eaten: Eaten
  code: NutrientCode
  show: (value: number) => string
  within?: (text: string) => string
}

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
