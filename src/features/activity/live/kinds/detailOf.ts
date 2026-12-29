import type { DetailOf } from '@/domain/activity'
import type { LiveProps } from '@/features/activity/live/liveProps'

export const detailOf = ({ item: { detail } }: LiveProps['going']): DetailOf<'reps'> =>
  detail.way === 'reps' ? detail : { way: 'reps', v: 1, sets: [] }
