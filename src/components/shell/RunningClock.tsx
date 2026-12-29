import type { ReactElement } from 'react'
import { useSeconds } from '@/components/activity'
import type { ActivityLine } from '@/contracts/activities'
import { clockText } from '@/page/format/clockText'

export function RunningClock({ item, name }: { item: ActivityLine; name: string }): ReactElement {
  const seconds = useSeconds(item)
  return (
    <span className={item.goingSince ? 'tab-going num' : 'tab-going still num'} aria-label={name}>
      {clockText(seconds)}
    </span>
  )
}
