'use client'
import { Fragment, type ReactElement, useState } from 'react'
import { ACTIVITY_LIMITS } from '@/config/activity'
import type { ActivityDetail, DetailOf, GymExercise, GymSet } from '@/domain/activity'
import { useExerciseName } from '@/features/activity/gym/exerciseName'
import { ExercisePicker } from '@/features/activity/gym/ExercisePicker'
import { keyOf, setsOfLast } from '@/features/activity/picture/barGroups'
import { useApp } from '@/page/app/useApp'
import { nextSet } from '@/rules/activity/nextSet'
import { AddSetRow } from './AddSetRow'
import { GymSetRow } from './GymSetRow'
import { replaced } from './lists'

interface GymSetRowsProps {
  detail: DetailOf<'gym'>
  last: ActivityDetail | null
  onChange: (detail: DetailOf<'gym'>) => void
}

// A row for each set, and under those of an exercise one that adds the next. The list has every exercise there is.
export function GymSetRows({ detail, last, onChange }: GymSetRowsProps): ReactElement {
  const { t } = useApp()
  const nameOf = useExerciseName()
  const [isPicking, setPicking] = useState(false)
  const { exercises } = detail
  const put = (i: number, sets: GymSet[]): void => {
    const exercise = exercises[i]
    if (exercise) onChange({ ...detail, exercises: replaced(exercises, i, { ...exercise, sets }) })
  }
  const withNext = (exercise: GymExercise): GymSet[] => [
    ...exercise.sets,
    nextSet(exercise.sets, setsOfLast(last, exercise)),
  ]
  const add = (i: number): void => {
    const exercise = exercises[i]
    if (exercise && exercise.sets.length < ACTIVITY_LIMITS.sets) put(i, withNext(exercise))
  }
  const pick = (picked: Pick<GymExercise, 'id' | 'name'>): void => {
    onChange({ ...detail, exercises: [...exercises, { ...picked, sets: withNext({ ...picked, sets: [] }) }] })
  }

  return (
    <>
      {exercises.map((exercise, i) => (
        <Fragment key={keyOf(exercise)}>
          {exercise.sets.map((set, k) => (
            <GymSetRow
              key={k}
              name={`${nameOf(exercise)} ${k + 1}`}
              set={set}
              onChange={(changed) => put(i, replaced(exercise.sets, k, changed))}
            />
          ))}
          {exercise.sets.length < ACTIVITY_LIMITS.sets && <AddSetRow label={nameOf(exercise)} onAdd={() => add(i)} />}
        </Fragment>
      ))}
      {exercises.length < ACTIVITY_LIMITS.exercises && (
        <AddSetRow label={t('act.gym.add')} onAdd={() => setPicking(true)} />
      )}
      <ExercisePicker
        open={isPicking}
        exercises={exercises}
        chosen={null}
        onClose={() => setPicking(false)}
        onChoose={(i) => {
          add(i)
          setPicking(false)
        }}
        onAdd={(exercise) => {
          pick(exercise)
          setPicking(false)
        }}
      />
    </>
  )
}
