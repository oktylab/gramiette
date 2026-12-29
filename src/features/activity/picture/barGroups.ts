import type { ActivityDetail, GymExercise, GymSet } from '@/domain/activity'

export interface PictureBar {
  /** of the last time; 0 when it had no such set */
  was: number
  /** null as long as it was not done */
  is: number | null
}

export interface BarGroup {
  key: string
  /** in what its own bars are measured: an exercise without a weight by its counts */
  unit: 'kg' | 'times' | 'seconds'
  bars: PictureBar[]
}

// More than these stand too close to be read.
const MOST_BARS = 10

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What was done beside what was done the last time, one bar for each. `now` is the one that is going on.
export function pairs(is: number[], was: number[], now?: number): PictureBar[] {
  const all = now === undefined ? is : [...is, now]
  const bars = Array.from({ length: Math.max(all.length, was.length) }, (_, i) => ({
    was: was[i] ?? 0,
    is: all[i] ?? null,
  }))
  const from = Math.max(0, Math.min(bars.length - MOST_BARS, all.length - Math.ceil(MOST_BARS / 2)))
  return bars.slice(from, from + MOST_BARS)
}

export const keyOf = ({ id, name = '' }: Pick<GymExercise, 'id' | 'name'>): string => id + name

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function setsOfLast(last: ActivityDetail | null, exercise: Pick<GymExercise, 'id' | 'name'>): GymSet[] {
  if (last?.way !== 'gym') return []
  return last.exercises.find((other) => keyOf(other) === keyOf(exercise))?.sets ?? []
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Up to three exercises: the chosen one with what comes before and after it.
export function gymGroups(exercises: GymExercise[], last: ActivityDetail | null, chosen: number): BarGroup[] {
  const from = Math.max(0, Math.min(chosen - 1, exercises.length - 3))
  return exercises.slice(from, from + 3).map((exercise) => {
    const before = setsOfLast(last, exercise)
    const isWeighed = [...exercise.sets, ...before].some(({ kg }) => kg > 0)
    const value = ({ kg, times }: GymSet): number => (isWeighed ? kg : times)
    return {
      key: keyOf(exercise),
      unit: isWeighed ? 'kg' : 'times',
      bars: pairs(exercise.sets.map(value), before.map(value)),
    }
  })
}
