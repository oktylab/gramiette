import type { ActivityLine } from '@/contracts/activities'

// One thing in a file of another app, drawn in the list like the app's own.
export interface FoundItem {
  id: string
  /** `here`: the app has it already; `empty`: there is nothing in it that the app could keep */
  is: 'new' | 'here' | 'empty'
  looks: Pick<ActivityLine, 'kind' | 'startedAt' | 'seconds' | 'distanceM' | 'outline' | 'fromApp'>
  /** answers the way back, or null when nothing was added */
  add: () => Promise<(() => Promise<unknown>) | null>
}
