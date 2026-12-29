import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import type { ActivityDetail, GymExercise } from '@/domain/activity'
import { keyOf, setsOfLast } from '@/features/activity/picture/barGroups'
import { useApp } from '@/page/app/useApp'
import { useExerciseName } from './exerciseName'
import { useSetsText } from './useSetsText'

interface ExerciseRowsProps {
  exercises: GymExercise[]
  chosen: number
  before: ActivityDetail | null
  onChoose: (i: number) => void
  onAdd: () => void
}

// The exercises of today with what was lifted, or what it was the last time.
export function ExerciseRows({ exercises, chosen, before, onChoose, onAdd }: ExerciseRowsProps): ReactElement {
  const { t } = useApp()
  const nameOf = useExerciseName()
  const { setsText } = useSetsText()

  function aboutOf(exercise: GymExercise): string | null {
    if (exercise.sets.length) return setsText(exercise.sets)
    const sets = setsOfLast(before, exercise)
    return sets.length ? t('act.lastTime', { what: setsText(sets) }) : null
  }
  return (
    <div className="act-exercises num">
      {exercises.map((exercise, i) => {
        const about = aboutOf(exercise)
        return (
          <button key={keyOf(exercise)} type="button" aria-pressed={i === chosen} onClick={() => onChoose(i)}>
            <span>
              <b>{nameOf(exercise)}</b>
              {about && <small>{about}</small>}
            </span>
            {i === chosen ? <em>{t('act.gym.now')}</em> : exercise.sets.length > 0 && <Icon name="check" />}
          </button>
        )
      })}
      <button type="button" onClick={onAdd}>
        <span>{t('act.gym.add')}</span>
        <Icon name="plus" />
      </button>
    </div>
  )
}
