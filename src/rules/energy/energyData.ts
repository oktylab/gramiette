import type { EnergyConfig } from '@/config/settings/energy'
import type { MeasureKind } from '@/domain/body'
import { addDays } from '@/domain/days'
import { countedDays, type EatenDay, type SaidDay } from '@/rules/days/countedDays'
import type { Body } from './body'
import { creatineMoves } from './creatine'
import { type LowDay, lowDays } from './lowDays'
import { type Eaten, LOW_ENERGY_DAYS } from './lowEnergy'
import type { ModelDay } from './model'

// Older days no longer change today's answer.
export const HISTORY_DAYS = 400

// Nobody remembers what they ate longer ago than this.
const ASK_DAYS = 14

type Measured = NonNullable<Body['measured']>
type Seen = Omit<ModelDay, 'date'>

export interface EnergyFacts {
  eaten: EatenDay[]
  said: SaidDay[]
  /** oldest first */
  weights: { date: string; weightKg: number }[]
  /** oldest first, however old */
  tape: { date: string; kind: MeasureKind; value: number }[]
  /** the days creatine was taken, oldest first */
  creatine: string[]
}

export interface EnergyData {
  /** one after the other, from the first thing known up to today */
  days: ModelDay[]
  /** they look half logged, and nobody has said yet */
  lowDays: LowDay[]
  /** the mean of the fully logged days of the last two weeks */
  eaten: Eaten | null
  /** started or stopped within the last weeks */
  creatine: boolean
  /** the newest of each kind, unless it is too old */
  measured: Measured
  lastWeight: { date: string; kg: number } | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function energyData(
  facts: EnergyFacts,
  today: string,
  targetOn: (date: string) => number | undefined,
  cfg: Pick<EnergyConfig, 'lowDayShare' | 'measuredFor'>,
): EnergyData {
  // today is not over, whatever was said about it: a check-in rests on whole days
  const saidBefore = facts.said.filter(({ date }) => date < today)
  const { counted, unsaid } = countedDays(facts.eaten, saidBefore, today)
  const low = lowDays(counted, unsaid, cfg.lowDayShare, targetOn)
  const creatine = creatineMoves(facts.creatine, today)
  const last = facts.weights.at(-1)
  return {
    days: everyDay(seenDays(facts, counted, low, today), creatine, today),
    lowDays: low.filter(({ date }) => date >= addDays(today, -ASK_DAYS)),
    eaten: lately(counted, low, today),
    creatine: creatine.has(today),
    measured: newestMeasured(facts.tape, addDays(today, -cfg.measuredFor)),
    lastWeight: last ? { date: last.date, kg: last.weightKg } : null,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function seenDays(
  { said, weights, tape }: EnergyFacts,
  counted: Map<string, number>,
  low: LowDay[],
  today: string,
): Map<string, Seen> {
  const days = new Map<string, Seen>()
  const add = (date: string, seen: Seen): void => void days.set(date, { ...days.get(date), ...seen })

  for (const { date, tags, status } of said) {
    if (tags.some((tag) => tag !== 'lifeChange')) add(date, { tagged: true })
    if (tags.includes('lifeChange')) add(date, { lifeChange: true })
    if (status === 'fast' && date < today) add(date, { fast: true })
  }
  for (const [date, intake] of counted) add(date, { intake })
  for (const { date } of low) add(date, { low: true })
  for (const { date, weightKg } of weights) add(date, { weightKg })
  for (const { date, kind, value } of tape)
    if (kind === 'waist' && date >= addDays(today, -HISTORY_DAYS)) add(date, { waistCm: value })
  return days
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function everyDay(seen: Map<string, Seen>, creatine: Set<string>, today: string): ModelDay[] {
  const [first] = [...seen.keys()].sort()
  const days: ModelDay[] = []
  if (first === undefined) return days
  for (let date = first; date <= today; date = addDays(date, 1))
    days.push({ date, ...seen.get(date), ...(creatine.has(date) ? { creatine: true } : {}) })
  return days
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A day that may be half logged says nothing about eating too little.
function lately(counted: Map<string, number>, low: LowDay[], today: string): Eaten | null {
  const doubted = new Set(low.map(({ date }) => date))
  const from = addDays(today, -LOW_ENERGY_DAYS)
  const kcal = [...counted].filter(([date]) => date >= from && !doubted.has(date)).map(([, value]) => value)
  return kcal.length ? { kcal: kcal.reduce((sum, value) => sum + value, 0) / kcal.length, days: kcal.length } : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function newestMeasured(tape: EnergyFacts['tape'], since: string): Measured {
  const measured: Measured = {}
  for (const { date, kind, value } of tape) {
    if (date < since) continue
    if (kind === 'bodyFat') measured.bodyFatPct = value
    else if (kind === 'waist') measured.waistCm = value
    else if (kind === 'neck') measured.neckCm = value
    else if (kind === 'hips') measured.hipsCm = value
  }
  return measured
}
