import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { LOOKS, type Shown } from './looks'

export function MotionMark({ motion }: { motion: Shown }): ReactElement {
  const { icon, isCounted } = LOOKS[motion]
  const isLooking = motion === 'finding' || motion === 'unsure'
  return (
    <span className={isLooking ? 'act-sees looks' : 'act-sees'}>
      <Icon name={icon} fill={isCounted} />
    </span>
  )
}
