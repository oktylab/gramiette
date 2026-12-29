import { FIRST_VALUES } from '@/config/activity'
import { type ActivityDetail, type ActivityKind, WAY_OF } from '@/domain/activity'

// What an activity begins with: the exercises, the pool and the speed of the last time, with nothing done yet.
export function firstDetail(kind: ActivityKind, last: ActivityDetail | null): ActivityDetail {
  const way = WAY_OF[kind]
  switch (way) {
    case 'route':
      return { way, v: 1, outline: [], bySlope: [] }
    case 'reps':
      return { way, v: 1, sets: [] }
    case 'rounds':
      return { way, v: 1, rounds: [] }
    case 'pool':
      return { way, v: 1, poolM: last?.way === way ? last.poolM : FIRST_VALUES.poolM, lengths: 0 }
    case 'mill': {
      const { kmh, slope } = (last?.way === way && last.legs[0]) || FIRST_VALUES.mill
      return { way, v: 1, legs: [{ at: 0, kmh, slope }] }
    }
    case 'gym': {
      const done = last?.way === way ? last.exercises.filter(({ sets }) => sets.length) : []
      const exercises = done.length ? done : FIRST_VALUES.exercises.map((id) => ({ id }))
      return { way, v: 1, exercises: exercises.map((exercise) => ({ ...exercise, sets: [] })) }
    }
  }
}
