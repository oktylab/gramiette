import type { ReactElement } from 'react'
import type { Activity } from '@/contracts/activities'
import { Facts } from '@/features/activity/card/Facts'
import { useFacts } from '@/features/activity/card/useFacts'

// What it came to: how far, how long and what it burned, and under them how fast and how high.
export function SavedFacts({ item }: { item: Activity }): ReactElement {
  const { kind, distanceM: metres, seconds, climbM, kcal } = item
  const { far, time, burned, fast, climb } = useFacts()({ kind, metres, seconds, climbM, kcal })
  return <Facts facts={[far, time, burned, fast, climb]} />
}
