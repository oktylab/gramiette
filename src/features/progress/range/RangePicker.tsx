'use client'
import type { ReactElement } from 'react'
import { Later } from '@/components/ui'
import { RangeButton } from './RangeButton'
import { RangeChoice, type RangeChoiceProps } from './RangeChoice'
import { useWanted } from './useWanted'

export function RangePicker({ day }: RangeChoiceProps): ReactElement {
  const { shown, own } = useWanted()
  return (
    <Later instead={<RangeButton range={day?.isShown ? null : shown} own={own} day={day?.date} />}>
      <RangeChoice day={day} />
    </Later>
  )
}
