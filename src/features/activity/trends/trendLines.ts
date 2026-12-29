import type { ActivityLine } from '@/contracts/activities'
import { sum } from '@/domain/numbers'
import type { GraphLine } from '@/features/activity/route/graphLine'
import type { T } from '@/i18n'
import { durationText } from '@/components/activity'
import type { Fmt } from '@/page/format/format'
import type { WayText } from '@/page/format/wayText'
import type { Bucket, Span } from './spans'

const SECONDS_AN_HOUR = 3600
const KM = 1000

export interface Words {
  t: T
  fmt: Fmt
  way: WayText
}

interface Measure {
  key: string
  name: string
  /** null when there is nothing to tell */
  value: (items: ActivityLine[]) => number | null
  say: (value: number) => string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How much of one kind was done, week by week or month by month.
export function trendLines(buckets: Bucket[], span: Span, words: Words): GraphLine[] {
  const { t, fmt } = words
  const name = ({ from }: Bucket): string =>
    span === 'year' ? fmt.date(from, { month: 'long', year: 'numeric' }) : t('act.trend.week', { date: fmt.date(from) })
  return measuresOf(words).flatMap(({ key, name: title, value, say }) => {
    const known = buckets.flatMap((bucket, i) => {
      const found = value(bucket.items)
      return found === null ? [] : [{ i, bucket, value: found }]
    })
    const values = known.map((one) => one.value)
    if (!values.some((one) => one > 0)) return []
    return [
      {
        key,
        name: title,
        values,
        xs: known.map(({ i }) => i),
        hasDots: true,
        isFilled: true,
        fromZero: true,
        say: (i) => {
          const one = known[i]
          return one ? `${say(one.value)}, ${name(one.bucket)}` : ''
        },
        sayAll: t('act.graph.mean', { what: say(sum(values) / values.length) }),
      },
    ]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function measuresOf({ t, fmt, way }: Words): Measure[] {
  const metres = (items: ActivityLine[]): number => sum(items.map(({ distanceM }) => distanceM ?? 0))
  return [
    {
      key: 'time',
      name: t('act.graph.time'),
      value: (items) => sum(items.map(({ seconds }) => seconds)),
      say: (seconds) => (seconds ? durationText(seconds, t) : t('act.minutes', { n: 0 })),
    },
    {
      key: 'distance',
      name: t('act.graph.distance'),
      value: metres,
      say: (long) => `${way.distance(long, 1)} ${way.unit}`,
    },
    {
      key: 'climb',
      name: t('act.trend.climb'),
      value: (items) => sum(items.map(({ climbM }) => climbM ?? 0)),
      say: way.height,
    },
    {
      key: 'speed',
      name: t('act.speed'),
      value: (items) => {
        const measured = items.filter(({ distanceM }) => distanceM)
        const hours = sum(measured.map(({ seconds }) => seconds)) / SECONDS_AN_HOUR
        return hours ? metres(measured) / KM / hours : null
      },
      say: (kmh) => `${way.speed(kmh)} ${way.speedUnit}`,
    },
    {
      key: 'sets',
      name: t('act.trend.sets'),
      value: (items) => sum(items.map(({ detail }) => setsIn(detail))),
      say: (sets) => fmt.num(sets, 0),
    },
    {
      key: 'lifted',
      name: t('act.trend.lifted'),
      value: (items) => sum(items.map(({ detail }) => liftedIn(detail))),
      say: (kg) => `${fmt.num(fmt.weightValue(kg), 0)} ${fmt.weightUnit}`,
    },
    {
      key: 'times',
      name: t('act.together'),
      value: (items) => sum(items.map(({ detail }) => (detail.way === 'reps' ? sum(detail.sets) : 0))),
      say: (times) => fmt.num(times, 0),
    },
  ]
}

const setsIn = (detail: ActivityLine['detail']): number =>
  detail.way === 'gym' ? sum(detail.exercises.map(({ sets }) => sets.length)) : 0

const liftedIn = (detail: ActivityLine['detail']): number =>
  detail.way === 'gym' ? sum(detail.exercises.flatMap(({ sets }) => sets.map(({ kg, times }) => kg * times))) : 0
