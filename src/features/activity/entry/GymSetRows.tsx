'use client'
import type { ReactElement } from 'react'
import { ACTIVITY_LIMITS } from '@/config/activity'
import type { ActivityDetail, DetailOf, GymExercise, GymSet } from '@/domain/activity'
import { useExerciseName } from '@/features/activity/gym/exerciseName'
import { keyOf, setsOfLast } from '@/features/activity/picture/barGroups'
import { nextSet } from '@/rules/activity/nextSet'
import { AddSetRow } from './AddSetRow'
import { GymSetRow } from './GymSetRow'
import { replaced } from './lists'

interface GymSetRowsProps {
  detail: DetailOf<'gym'>
  last: ActivityDetail | null
  onChange: (detail: DetailOf<'gym'>) => void
}

export function GymSetRows({ detail, last, onChange }: GymSetRowsProps): ReactElement {
  const nameOf = useExerciseName()
  const { exercises } = detail
  const put = (i: number, sets: GymSet[]): void => {
    const exercise = exercises[i]
    if (exercise) onChange({ ...detail, exercises: replaced(exercises, i, { ...exercise, sets }) })
  }
  const add = (i: number, exercise: GymExercise): void => {
    put(i, [...exercise.sets, nextSet(exercise.sets, setsOfLast(last, exercise))])
  }

  return (
    <>
      {exercises.map((exercise, i) => (
        <div key={keyOf(exercise)}>
          {exercise.sets.map((set, k) => (
            <GymSetRow
              key={k}
              name={`${nameOf(exercise)} ${k + 1}`}
              set={set}
              onChange={(changed) => put(i, replaced(exercise.sets, k, changed))}
            />
          ))}
          {exercise.sets.length < ACTIVITY_LIMITS.sets && (
            <AddSetRow label={nameOf(exercise)} onAdd={() => add(i, exercise)} />
          )}
        </div>
      ))}
    </>
  )
}
