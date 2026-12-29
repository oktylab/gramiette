import type { ActivityDetail, DetailOf, GymExercise } from '@/domain/activity'
import { keyOf } from '@/features/activity/picture/barGroups'
import type { GraphLine } from '@/features/activity/route/graphLine'
import type { Look } from './look'
import { overTime } from './overTime'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The heaviest set of each exercise, from one time to the next; without a weight the longest set.
export function gymLines(look: Look, { exercises }: DetailOf<'gym'>): GraphLine[] {
  const { t, fmt, nameOf } = look
  return exercises
    .filter(({ sets }) => sets.length)
    .flatMap((exercise) => {
      const isWeighed = exercise.sets.some(({ kg }) => kg > 0)
      return overTime(look, {
        key: keyOf(exercise),
        name: nameOf(exercise),
        value: ({ detail }) => bestOf(detail, exercise, isWeighed ? 'kg' : 'times'),
        say: (value) =>
          isWeighed ? `${fmt.num(fmt.weightValue(value), 1)} ${fmt.weightUnit}` : t('act.gym.times', { n: value }),
      })
    })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function bestOf(detail: ActivityDetail, exercise: GymExercise, by: 'kg' | 'times'): number | null {
  if (detail.way !== 'gym') return null
  const sets = detail.exercises.find((other) => keyOf(other) === keyOf(exercise))?.sets ?? []
  return sets.length ? Math.max(...sets.map((set) => set[by])) : null
}
