import type { ActivityLine } from '@/contracts/activities'
import { sum } from '@/domain/numbers'
import { clockText } from '@/page/format/clockText'
import type { GraphLine } from '@/features/activity/route/graphLine'
import type { Look } from './look'
import { type Measure, overTime } from './overTime'

type Counts = (item: ActivityLine) => number[]

const setsOf: Counts = ({ detail }) => (detail.way === 'reps' ? detail.sets : [])
const roundsOf: Counts = ({ detail }) => (detail.way === 'rounds' ? detail.rounds : [])
const all =
  (counts: Counts): Measure['value'] =>
  (item) =>
    sum(counts(item)) || null
const best =
  (counts: Counts): Measure['value'] =>
  (item) =>
    Math.max(0, ...counts(item)) || null

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function repsLines(look: Look): GraphLine[] {
  const { t, fmt } = look
  const say = (value: number): string => fmt.num(value, 0)
  return [
    ...overTime(look, { key: 'all', name: t('act.together'), value: all(setsOf), say }),
    ...overTime(look, { key: 'best', name: t('act.graph.bestSet'), value: best(setsOf), say }),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function roundsLines(look: Look): GraphLine[] {
  const { t } = look
  return [
    ...overTime(look, { key: 'all', name: t('act.together'), value: all(roundsOf), say: clockText }),
    ...overTime(look, { key: 'best', name: t('act.graph.longest'), value: best(roundsOf), say: clockText }),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function poolLines(look: Look): GraphLine[] {
  const { t, fmt } = look
  return [
    ...overTime(look, {
      key: 'distance',
      name: t('act.graph.distance'),
      value: ({ distanceM }) => distanceM,
      say: (metres) => `${fmt.num(metres, 0)} m`,
    }),
    ...overTime(look, {
      key: 'pace',
      name: t('act.graph.per100'),
      value: ({ distanceM, seconds }) => (distanceM ? seconds / (distanceM / 100) : null),
      say: clockText,
    }),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Of what has nothing but its time.
export function timeLines(look: Look): GraphLine[] {
  const { t } = look
  return overTime(look, {
    key: 'time',
    name: t('act.graph.time'),
    value: ({ seconds }) => Math.round(seconds / 60),
    say: (n) => t('act.minutes', { n }),
  })
}
