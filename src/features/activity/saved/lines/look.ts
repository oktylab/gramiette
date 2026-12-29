import type { ActivityLine } from '@/contracts/activities'
import type { GymExercise } from '@/domain/activity'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'
import type { WayText } from '@/page/format/wayText'
import type { Profile } from '@/rules/activity/profile'

// What a graph is made of, and the words it is read in.
export interface Look {
  item: ActivityLine
  /** the newest first */
  list: ActivityLine[]
  /** of a route that has a way */
  profile: Profile | null
  t: T
  fmt: Fmt
  way: WayText
  nameOf: (exercise: Pick<GymExercise, 'id' | 'name'>) => string
}
