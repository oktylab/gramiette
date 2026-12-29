import type { GymExercise } from '@/domain/activity'
import { useApp } from '@/page/app/useApp'

export type ExerciseName = (exercise: Pick<GymExercise, 'id' | 'name'>) => string

export function useExerciseName(): ExerciseName {
  const { t } = useApp()
  return ({ id, name }) => (id === 'own' ? (name ?? '') : t(`act.exercise.${id}`))
}
