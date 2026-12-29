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
  /** metres up */
  climbM?: number
}

interface Lifted {
  kg: number
  exercise: GymExercise
}

// Days a longest one is measured against, and as many others it takes to say so.
const LONGEST_DAYS = 28
const LEAST_OTHERS = 2
// Metres of climb worth a sentence.
const LEAST_CLIMB = 10

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The one thing worth saying of an activity, from its numbers and those of the ones before it. Null when there is none.
export function sentenceOf(item: ActivityLine, last: ActivityLine | null, list: ActivityLine[]): Sentence | null {
  const { detail, climbM } = item
  switch (detail.way) {
    case 'route':
      return ofRoute(item, list)
    case 'gym':
      return ofGym(detail, last?.detail ?? null)
    case 'mill':
      return climbM && climbM >= LEAST_CLIMB ? { key: 'act.say.climbedInside', climbM } : { key: 'act.say.steady' }
    case 'reps':
    case 'rounds':
    case 'pool':
      return ofCounts(detail, last?.detail)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ofRoute(item: ActivityLine, list: ActivityLine[]): Sentence | null {
  const { distanceM, climbM } = item
  if (!distanceM) return { key: 'act.say.noRoute' }
  if (isLongest(item, list)) return { key: 'act.say.longest' }
  if (climbM === null) return null
  return climbM >= LEAST_CLIMB ? { key: 'act.say.climbed', climbM } : { key: 'act.say.flat' }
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
function ofGym({ exercises }: DetailOf<'gym'>, last: ActivityDetail | null): Sentence {
  const done = exercises.filter(({ sets }) => sets.length)
  if (!done.length) return { key: 'act.say.timeOnly' }
  const [best] = done.map((exercise) => liftedMore(exercise, last)).sort((a, b) => b.kg - a.kg)
  if (best && best.kg > 0) return { key: 'act.say.lifted', lifted: best }
  return { key: done.length === 1 ? 'act.say.exercise' : 'act.say.exercises', values: { n: done.length } }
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
  if (n > 0) return { key: MORE[now.way][n === 1 ? 'one' : 'many'], values: { n } }
  return now.way === 'pool' ? { key: 'act.say.lengths', values: { n: now.lengths } } : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function countOf(detail: Counted): number {
  if (detail.way === 'pool') return detail.lengths
  return detail.way === 'rounds' ? detail.rounds.length : sum(detail.sets)
}
