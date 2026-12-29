import type { ReactElement } from 'react'
import type { ActivityLine } from '@/contracts/activities'
import type { GymExercise } from '@/domain/activity'
import { useExerciseName } from '@/features/activity/gym/exerciseName'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'
import type { Fmt } from '@/page/format/format'
import { Bars } from './Bars'
import { type BarGroup, gymGroups, keyOf, pairs } from './barGroups'
import { Belt } from './Belt'
import { Pool } from './Pool'

interface DonePictureProps {
  /** in ink; null before anything was done */
  item: ActivityLine | null
  /** pale, behind it */
  last: ActivityLine | null
  /** the exercise that stands out */
  chosen?: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What was done, for every kind but a route.
export function DonePicture({ item, last, chosen }: DonePictureProps): ReactElement | null {
  const { fmt } = useApp()
  const nameOf = useExerciseName()
  const detail = (item ?? last)?.detail
  const label = labelIn(fmt)
  switch (detail?.way) {
    case 'gym': {
      const exercises = item ? detail.exercises : detail.exercises.map((exercise) => ({ ...exercise, sets: [] }))
      return <Bars groups={namedGroups({ exercises, last, chosen, nameOf })} label={label} labelsLast={!item} />
    }
    case 'reps':
    case 'rounds': {
      const unit = detail.way === 'reps' ? 'times' : 'seconds'
      return (
        <Bars
          groups={[{ key: unit, unit, bars: pairs(countsOf(item), countsOf(last)) }]}
          label={label}
          labelsLast={!item}
        />
      )
    }
    case 'pool': {
      return <Pool lengths={lengthsOf(item)} last={lengthsOf(last)} />
    }
    case 'mill': {
      const belted = (of: ActivityLine | null): { legs: typeof detail.legs; seconds: number } | null =>
        of?.detail.way === 'mill' ? { legs: of.detail.legs, seconds: of.seconds } : null
      return <Belt now={belted(item)} last={belted(last)} />
    }
    case 'route':
    case undefined:
      return null
  }
}

const labelIn =
  (fmt: Fmt) =>
  (value: number, { unit }: BarGroup): string => {
    if (unit === 'seconds') return clockText(value)
    return unit === 'kg' ? fmt.num(fmt.weightValue(value), 1) : fmt.num(value, 0)
  }

interface Gym {
  exercises: GymExercise[]
  last: ActivityLine | null
  chosen: number | undefined
  nameOf: (exercise: GymExercise) => string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Each group with the name of its exercise, quiet while another one is chosen.
function namedGroups({ exercises, last, chosen, nameOf }: Gym): BarGroup[] {
  return gymGroups(exercises, last?.detail ?? null, chosen ?? 0).map((group) => {
    const at = exercises.findIndex((exercise) => keyOf(exercise) === group.key)
    const exercise = exercises[at]
    return { ...group, name: exercise && nameOf(exercise), isQuiet: chosen !== undefined && at !== chosen }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function countsOf(item: ActivityLine | null): number[] {
  if (item?.detail.way === 'reps') return item.detail.sets
  return item?.detail.way === 'rounds' ? item.detail.rounds : []
}

const lengthsOf = (item: ActivityLine | null): number => (item?.detail.way === 'pool' ? item.detail.lengths : 0)
