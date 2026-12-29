'use client'
import type { ReactElement } from 'react'
import { NumberField } from '@/components/ui'
import { ACTIVITY_LIMITS } from '@/config/activity'
import type { ActivityDetail, DetailOf, GymExercise, GymSet } from '@/domain/activity'
import { tenths } from '@/domain/numbers'
import { lbToKg } from '@/domain/units'
import { useExerciseName } from '@/features/activity/gym/exerciseName'
import { keyOf, setsOfLast } from '@/features/activity/picture/barGroups'
import { useApp } from '@/page/app/useApp'
import { nextSet } from '@/rules/activity/nextSet'
import { AddSetRow } from './AddSetRow'
import { replaced, whole } from './lists'

interface GymSetRowsProps {
  detail: DetailOf<'gym'>
  last: ActivityDetail | null
  onChange: (detail: DetailOf<'gym'>) => void
}

export function GymSetRows({ detail, last, onChange }: GymSetRowsProps): ReactElement {
  const { t, fmt } = useApp()
  const nameOf = useExerciseName()
  const { exercises } = detail
  const toKg = (shown: number | null): number => (fmt.weightUnit === 'lb' ? lbToKg(shown ?? 0) : (shown ?? 0))

  const add = (i: number, exercise: GymExercise): void => {
    const sets = [...exercise.sets, nextSet(exercise.sets, setsOfLast(last, exercise))]
    onChange({ ...detail, exercises: replaced(exercises, i, { ...exercise, sets }) })
  }

  const row = (i: number, k: number, set: GymSet, name: string): ReactElement => {
    const change = (part: Partial<GymSet>): void => {
      const exercise = exercises[i]
      if (!exercise) return
      const sets = replaced(exercise.sets, k, { ...set, ...part })
      onChange({ ...detail, exercises: replaced(exercises, i, { ...exercise, sets }) })
    }
    return (
      <div key={`${i} ${k}`} className="lrow">
        <span className="lrow-m">{name}</span>
        <span className="flex gap-2 numf-pair">
          <NumberField
            label={`${name}, ${t('act.gym.weight')}`}
            value={tenths(fmt.weightValue(set.kg))}
            max={tenths(fmt.weightValue(ACTIVITY_LIMITS.kg))}
            unit={fmt.weightUnit}
            onChange={(shown) => change({ kg: toKg(shown) })}
          />
          <NumberField
            label={`${name}, ${t('act.gym.count')}`}
            value={set.times}
            max={ACTIVITY_LIMITS.times}
            unit="×"
            onChange={(times) => change({ times: Math.max(1, whole(times)) })}
          />
        </span>
      </div>
    )
  }
  return (
    <>
      {exercises.map((exercise, i) => (
        <div key={keyOf(exercise)}>
          {exercise.sets.map((set, k) => row(i, k, set, `${nameOf(exercise)} ${k + 1}`))}
          {exercise.sets.length < ACTIVITY_LIMITS.sets && (
            <AddSetRow label={nameOf(exercise)} onAdd={() => add(i, exercise)} />
          )}
        </div>
      ))}
    </>
  )
}
