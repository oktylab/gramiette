import type { ActivityLine } from '@/contracts/activities'
import type { Going } from './useGoing'

export interface LiveProps {
  going: Going
  /** the last one of this kind */
  last: ActivityLine | null
  isUp: boolean
  onUp: (isUp: boolean) => void
}
