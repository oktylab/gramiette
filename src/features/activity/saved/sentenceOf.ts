import type { ActivityLine } from '@/contracts/activities'
import type { ActivityDetail, DetailOf, GymExercise } from '@/domain/activity'
import { addDays } from '@/domain/days'
import { sum } from '@/domain/numbers'
import { setsOfLast } from '@/features/activity/picture/barGroups'
import type { MessageKey } from '@/i18n'

export interface Sentence {
  key: MessageKey
  values?: Record<string, number>
  /** what was lifted more than the last time, and on which exercise */
  lifted?: Lifted
}

interface Lifted {
  kg: number
  exercise: GymExercise
}

// Days a longest one is measured against, and as many others it takes to say so.
const LONGEST_DAYS = 28
const LEAST_OTHERS = 2

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Said only of what went better than before.
export function sentenceOf(item: ActivityLine, last: ActivityLine | null, list: ActivityLine[]): Sentence | null {
  const { detail } = item
  switch (detail.way) {
    case 'route':
      return isLongest(item, list) ? { key: 'act.say.longest' } : null
    case 'gym':
      return ofGym(detail, last?.detail ?? null)
    case 'mill':
      return null
    case 'reps':
    case 'rounds':
    case 'pool':
      return ofCounts(detail, last?.detail)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isLongest({ id, kind, date, distanceM }: ActivityLine, list: ActivityLine[]): boolean {
  const from = addDays(date, -LONGEST_DAYS)
  const others = list.filter((one) => one.id !== id && one.kind === kind && one.date >= from && one.date <= date)
  return others.length >= LEAST_OTHERS && others.every((one) => (one.distanceM ?? 0) < (distanceM ?? 0))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ofGym({ exercises }: DetailOf<'gym'>, last: ActivityDetail | null): Sentence | null {
  const [best] = exercises.map((exercise) => liftedMore(exercise, last)).sort((a, b) => b.kg - a.kg)
  return best && best.kg > 0 ? { key: 'act.say.lifted', lifted: best } : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function liftedMore(exercise: GymExercise, last: ActivityDetail | null): Lifted {
  const before = setsOfLast(last, exercise)
  const heaviest = (sets: GymExercise['sets']): number => Math.max(0, ...sets.map(({ kg }) => kg))
  return { exercise, kg: before.length ? heaviest(exercise.sets) - heaviest(before) : 0 }
}

type Counted = DetailOf<'reps' | 'rounds' | 'pool'>

const MORE = {
  reps: { one: 'act.say.more', many: 'act.say.more' },
  rounds: { one: 'act.say.moreRound', many: 'act.say.moreRounds' },
  pool: { one: 'act.say.moreLength', many: 'act.say.moreLengths' },
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ofCounts(now: Counted, last: ActivityDetail | undefined): Sentence | null {
  const n = last?.way === now.way ? countOf(now) - countOf(last) : 0
  return n > 0 ? { key: MORE[now.way][n === 1 ? 'one' : 'many'], values: { n } } : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function countOf(detail: Counted): number {
  if (detail.way === 'pool') return detail.lengths
  return detail.way === 'rounds' ? detail.rounds.length : sum(detail.sets)
}
