import type { ReactElement } from 'react'
import { durationText, useWay } from '@/components/activity'
import type { Activity } from '@/contracts/activities'
import { sum } from '@/domain/numbers'
import { Numbers } from '@/features/activity/live/Numbers'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'

// The number that matters for this kind, and the time beside it. What was only timed has its time alone.
export function SavedNumbers({ item }: { item: Activity }): ReactElement {
  const { t, fmt } = useApp()
  const way = useWay()
  const { detail, distanceM, seconds } = item
  const time = durationText(seconds, t)
  const gone = metresOf(item)
  switch (detail.way) {
    case 'route':
    case 'mill':
      if (gone !== null) return <Numbers main={way.distance(gone)} unit={way.unit} second={time} />
      break
    case 'pool':
      return <Numbers main={fmt.num(distanceM ?? 0, 0)} unit="m" second={time} />
    case 'gym': {
      const sets = sum(detail.exercises.map((exercise) => exercise.sets.length))
      if (sets) return <Numbers main={sets} unit={t(sets === 1 ? 'act.unit.set' : 'act.unit.sets')} second={time} />
      break
    }
    case 'reps':
      if (detail.sets.length)
        return (
          <Numbers main={fmt.num(sum(detail.sets), 0)} unit={t(`act.kind.${item.kind}`).toLowerCase()} second={time} />
        )
      break
    case 'rounds':
      if (detail.rounds.length)
        return (
          <Numbers
            main={clockText(sum(detail.rounds))}
            second={t(detail.rounds.length === 1 ? 'act.round' : 'act.rounds', { n: detail.rounds.length })}
          />
        )
      break
  }
  return <Numbers main={time} />
}

// Somebody whose place is known went 0 metres; without a place nothing is known.
const metresOf = ({ distanceM, track }: Activity): number | null => distanceM || (track ? 0 : null)
