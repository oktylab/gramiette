import type { ReactElement } from 'react'
import type { ActivityLine } from '@/contracts/activities'
import { useExerciseName } from '@/features/activity/gym/exerciseName'
import { useApp } from '@/page/app/useApp'
import { Bars } from './Bars'
import { pairs } from './barGroups'
import { Belt } from './Belt'
import { Pool } from './Pool'
import { countsOf } from './countsOf'
import { labelIn } from './labelIn'
import { lengthsOf } from './lengthsOf'
import { namedGroups } from './namedGroups'

interface DonePictureProps {
  /** in ink; null before anything was done */
  item: ActivityLine | null
  /** pale, behind it */
  last: ActivityLine | null
  /** the exercise that stands out */
  chosen?: number
}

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
