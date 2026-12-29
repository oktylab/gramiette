import type { ActivityLine } from '@/contracts/activities'
import { ACTIVITY_KINDS, type ActivityKind } from '@/domain/activity'
import { useStoredChoice } from '@/page/storage/useStoredChoice'

const FIRST: ActivityKind[] = ['walk', 'run', 'gym']

interface Kinds {
  kind: ActivityKind
  choose: (kind: ActivityKind) => void
  /** beside the button, one tap away */
  near: ActivityKind[]
}

// The kind of the last time, and the three that are done most lately. They stand in a fixed order, so none moves under
// the finger.
export function useKinds(list: ActivityLine[]): Kinds {
  const [kind, choose] = useStoredChoice<ActivityKind>('portion.activityKind', ACTIVITY_KINDS, 'walk')
  const lately = [...new Set([kind, ...list.map((item) => item.kind), ...FIRST])].slice(0, FIRST.length)
  return { kind, choose, near: ACTIVITY_KINDS.filter((one) => lately.includes(one)) }
}
