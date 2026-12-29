'use client'
import { type ReactElement, useState } from 'react'
import { Row, SheetFoot, TextField } from '@/components/ui'
import { ACTIVITY_LIMITS } from '@/config/activity'
import { EXERCISES, type GymExercise } from '@/domain/activity'
import { matches } from '@/domain/matches'
import { keyOf } from '@/features/activity/picture/barGroups'
import { useApp } from '@/page/app/useApp'
import { useExerciseName } from './exerciseName'

type Picked = Pick<GymExercise, 'id' | 'name'>

export interface ExerciseListProps {
  /** the keys of those that are in the list already */
  there: string[]
  onPick: (exercise: Picked) => void
}

// The words that find one also name a new one.
export function ExerciseList({ there, onPick }: ExerciseListProps): ReactElement {
  const { t } = useApp()
  const nameOf = useExerciseName()
  const [words, setWords] = useState('')
  const name = words.trim()
  const found = EXERCISES.filter((id) => id !== 'own')
    .map((id): Picked => ({ id }))
    .filter((exercise) => !there.includes(keyOf(exercise)) && matches(nameOf(exercise), words))
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b)))
  const own: Picked = { id: 'own', name }
  return (
    <div className="grid gap-4">
      <TextField label={t('act.gym.name')} value={words} onChange={setWords} maxLength={ACTIVITY_LIMITS.nameLength} />
      {found.length > 0 && (
        <div className="sect-b">
          {found.map((exercise) => (
            <Row key={exercise.id} title={nameOf(exercise)} onClick={() => onPick(exercise)} />
          ))}
        </div>
      )}
      {!found.length && !!name && !there.includes(keyOf(own)) && (
        <SheetFoot label={t('act.gym.own', { name })} onGo={() => onPick(own)} />
      )}
    </div>
  )
}
