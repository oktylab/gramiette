import type { ActivityLine } from '@/contracts/activities'
import type { GymExercise } from '@/domain/activity'
import { type BarGroup, gymGroups, keyOf } from './barGroups'

interface Gym {
  exercises: GymExercise[]
  last: ActivityLine | null
  chosen: number | undefined
  nameOf: (exercise: GymExercise) => string
}

// Each group with the name of its exercise, quiet while another one is chosen.
export function namedGroups({ exercises, last, chosen, nameOf }: Gym): BarGroup[] {
  return gymGroups(exercises, last?.detail ?? null, chosen ?? 0).map((group) => {
    const at = exercises.findIndex((exercise) => keyOf(exercise) === group.key)
    const exercise = exercises[at]
    return { ...group, name: exercise && nameOf(exercise), isQuiet: chosen !== undefined && at !== chosen }
  })
}
