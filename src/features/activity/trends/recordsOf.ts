import { durationText } from '@/components/activity'
import type { ActivityLine } from '@/contracts/activities'
import type { ActivityWay } from '@/domain/activity'
import { sum } from '@/domain/numbers'
import type { ExerciseName } from '@/features/activity/gym/exerciseName'
import { keyOf } from '@/features/activity/picture/barGroups'
import { clockText } from '@/page/format/clockText'
import type { Words } from './trendLines'

// A sprint to the bus is no record of a walk.
const LEAST_FAST_M = 1000
const LEAST_FAST_POOL_M = 100
const TO_KMH = 3.6

export interface BestOne {
  key: string
  name: string
  value: string
  item: ActivityLine
}

interface Measure {
  key: string
  name: string
  /** the most is the best; 0 is none */
  value: (item: ActivityLine) => number
  say: (value: number) => string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The best of one kind, each with the activity it comes from. The first who did it keeps it.
export function recordsOf(list: ActivityLine[], words: Words & { nameOf: ExerciseName }): BestOne[] {
  const [any] = list
  if (!any) return []
  const oldestFirst = list.toReversed()
  return measuresOf(any.detail.way, list, words).flatMap(({ key, name, value, say }) => {
    const best = oldestFirst.reduce<{ item: ActivityLine; value: number } | null>((found, item) => {
      const here = value(item)
      return here > (found?.value ?? 0) ? { item, value: here } : found
    }, null)
    return best ? [{ key, name, value: say(best.value), item: best.item }] : []
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function measuresOf(way: ActivityWay, list: ActivityLine[], words: Words & { nameOf: ExerciseName }): Measure[] {
  const { t, fmt } = words
  const count = (value: number): string => fmt.num(value, 0)
  const longest = {
    key: 'time',
    name: t('act.record.time'),
    value: ({ seconds }: ActivityLine) => seconds,
    say: (seconds: number) => durationText(seconds, t),
  }
  switch (way) {
    case 'route':
    case 'mill':
      return [...ofWay(words), longest]
    case 'pool':
      return [...ofPool(words), longest]
    case 'gym':
      return [...ofGym(list, words), longest]
    case 'reps':
      return [
        { key: 'set', name: t('act.graph.bestSet'), value: (item) => Math.max(0, ...countsOf(item)), say: count },
        { key: 'all', name: t('act.record.all'), value: (item) => sum(countsOf(item)), say: count },
      ]
    case 'rounds':
      return [
        { key: 'round', name: t('act.record.round'), value: (item) => Math.max(0, ...countsOf(item)), say: clockText },
        { key: 'all', name: t('act.record.all'), value: (item) => sum(countsOf(item)), say: clockText },
        longest,
      ]
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ofWay({ t, way }: Words): Measure[] {
  return [
    {
      key: 'far',
      name: t('act.record.far'),
      value: ({ distanceM }) => distanceM ?? 0,
      say: (metres) => `${way.distance(metres)} ${way.unit}`,
    },
    {
      key: 'fast',
      name: t('act.record.fast'),
      value: ({ distanceM, seconds }) =>
        seconds && (distanceM ?? 0) >= LEAST_FAST_M ? ((distanceM ?? 0) / seconds) * TO_KMH : 0,
      say: (kmh) => `${way.speed(kmh)} ${way.speedUnit}`,
    },
    { key: 'climb', name: t('act.record.climb'), value: ({ climbM }) => climbM ?? 0, say: way.height },
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ofPool({ t, fmt }: Words): Measure[] {
  return [
    {
      key: 'far',
      name: t('act.record.far'),
      value: ({ distanceM }) => distanceM ?? 0,
      say: (metres) => `${fmt.num(metres, 0)} m`,
    },
    {
      key: 'fast',
      name: t('act.record.fast100'),
      value: ({ distanceM, seconds }) =>
        seconds && (distanceM ?? 0) >= LEAST_FAST_POOL_M ? (distanceM ?? 0) / seconds : 0,
      say: (speed) => clockText(LEAST_FAST_POOL_M / speed),
    },
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The heaviest set of each exercise that was done with a weight, the one done most often first.
function ofGym(list: ActivityLine[], { fmt, nameOf }: Words & { nameOf: ExerciseName }): Measure[] {
  const all = list.flatMap(({ detail }) => (detail.way === 'gym' ? detail.exercises : []))
  const byExercise = [...Map.groupBy(all, keyOf)].toSorted(([, a], [, b]) => b.length - a.length)
  return byExercise.flatMap(([key, [one]]) => {
    if (!one) return []
    return {
      key,
      name: nameOf(one),
      value: ({ detail }) => {
        const same = detail.way === 'gym' ? detail.exercises.filter((exercise) => keyOf(exercise) === key) : []
        return Math.max(0, ...same.flatMap(({ sets }) => sets.map(({ kg }) => kg)))
      },
      say: (kg) => `${fmt.num(fmt.weightValue(kg), 1)} ${fmt.weightUnit}`,
    }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const countsOf = ({ detail }: ActivityLine): number[] => {
  if (detail.way === 'reps') return detail.sets
  return detail.way === 'rounds' ? detail.rounds : []
}
