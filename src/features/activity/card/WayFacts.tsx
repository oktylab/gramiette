import type { ReactElement } from 'react'
import { Facts } from './Facts'
import { type Gone, useFacts } from './useFacts'

interface WayFactsProps {
  gone: Gone
  /** what may still come to how far it was */
  more?: string | undefined
  /** read at arm's length */
  isLive?: boolean
  /** nothing is counted now */
  isQuiet?: boolean
}

// How far, how long and what it burned, and under them how high and how fast. The last is not known at first, and nothing
// moves aside for it.
export function WayFacts({ gone, more, ...looks }: WayFactsProps): ReactElement {
  const { far, time, burned, climb, fast } = useFacts()(gone)
  return <Facts facts={[{ ...far, more }, time, burned, climb, fast]} {...looks} />
}
