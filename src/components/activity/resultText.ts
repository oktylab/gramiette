import type { ActivityLine } from '@/contracts/activities'
import { sum } from '@/domain/numbers'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'
import type { WayText } from '@/page/format/wayText'
import { durationText } from './durationText'

interface Reader {
  t: T
  num: Fmt['num']
  way: WayText
}

// The one number a list shows of an activity. What was only timed shows its time.
export function resultText({ detail, distanceM, seconds }: ActivityLine, { t, num, way }: Reader): string {
  const time = durationText(seconds, t)
  switch (detail.way) {
    case 'route':
    case 'mill':
      return distanceM ? `${way.distance(distanceM, 1)} ${way.unit}` : time
    case 'pool':
      return `${num(detail.lengths * detail.poolM, 0)} m`
    case 'gym': {
      const sets = sum(detail.exercises.map((exercise) => exercise.sets.length))
      return sets ? t(sets === 1 ? 'act.set' : 'act.sets', { n: sets }) : time
    }
    case 'reps':
      return detail.sets.length ? num(sum(detail.sets), 0) : time
    case 'rounds':
      return detail.rounds.length
        ? t(detail.rounds.length === 1 ? 'act.round' : 'act.rounds', { n: detail.rounds.length })
        : time
  }
}
