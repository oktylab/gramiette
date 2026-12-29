'use client'
import { type ReactElement, useState } from 'react'
import { Icon, Row, SheetFoot, TextField } from '@/components/ui'
import { ACTIVITY_LIMITS } from '@/config/activity'
import { EXERCISES, type GymExercise } from '@/domain/activity'
import { matches } from '@/domain/matches'
import { keyOf } from '@/features/activity/picture/barGroups'
import { useApp } from '@/page/app/useApp'
import { useExerciseName } from './exerciseName'
import { useSetsText } from './useSetsText'

type Picked = Pick<GymExercise, 'id' | 'name'>

export interface ExerciseListProps {
  /** those of today */
  exercises: GymExercise[]
  /** the one that is being done, if any is */
  chosen: number | null
  onChoose: (i: number) => void
  onAdd: (exercise: Picked) => void
}

// Those of today on top, then every other one. The words that find one also name a new one.
export function ExerciseList({ exercises, chosen, onChoose, onAdd }: ExerciseListProps): ReactElement {
  const { t } = useApp()
  const nameOf = useExerciseName()
  const { setsText } = useSetsText()
  const [words, setWords] = useState('')
  const name = words.trim()
  const isFound = (exercise: Picked): boolean => matches(nameOf(exercise), words)
  const there = exercises.map(keyOf)
  const others = EXERCISES.filter((id) => id !== 'own')
    .map((id): Picked => ({ id }))
    .filter((exercise) => !there.includes(keyOf(exercise)) && isFound(exercise))
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b)))
  const own: Picked = { id: 'own', name }
  const isToday = exercises.some(isFound)
  return (
    <div className="grid gap-4">
      <TextField label={t('act.gym.name')} value={words} onChange={setWords} maxLength={ACTIVITY_LIMITS.nameLength} />
      {isToday && (
        <div className="sect-b">
          {exercises.map(
            (exercise, i) =>
              isFound(exercise) && (
                <Row
                  key={keyOf(exercise)}
                  title={nameOf(exercise)}
                  subtitle={exercise.sets.length ? setsText(exercise.sets) : null}
                  onClick={() => onChoose(i)}
                >
                  {i === chosen && <Icon name="check" />}
                </Row>
              ),
          )}
        </div>
      )}
      {others.length > 0 && (
        <div className="sect-b">
          {others.map((exercise) => (
            <Row key={exercise.id} title={nameOf(exercise)} onClick={() => onAdd(exercise)}>
              <Icon name="plus" />
            </Row>
          ))}
        </div>
      )}
      {!others.length && !isToday && !!name && <SheetFoot label={t('act.gym.own', { name })} onGo={() => onAdd(own)} />}
    </div>
  )
}
