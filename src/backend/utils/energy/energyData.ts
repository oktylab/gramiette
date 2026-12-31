import { mean } from '@/shared/utils/numbers'
import type { CheckIn } from '@/shared/schemas/energy/checkIns'
import type { Goal } from '@/shared/schemas/energy/goals'
import type { MacroTargets } from '@/shared/schemas/energy/targets'
import type { ListedDay } from '@/shared/schemas/diary/days'
import { ENERGY_DAYS } from '@/backend/config/energy/energyDays'
import type { EnergyConfig } from '@/shared/calculations/energy/energyConfig'
import type { MeasureKind } from '@/shared/enums/body'
import { addDays } from '@/shared/utils/days'
import type { Body } from '@/shared/calculations/body/composition'
import { countedDays, type EatenDay } from '@/backend/utils/diary/countedDays'
import { recordedBurn, type RecordedDay } from '@/backend/utils/energy/recordedBurn'
import { type RecordedBurn } from '@/shared/calculations/energy/person'
import { type Eaten, type LowDay, lowDays } from './lowDays'
import type { ModelDay } from './model'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Measured = NonNullable<Body['measured']>

type Seen = Omit<ModelDay, 'date'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface EnergyFacts {
  eaten: EatenDay[]
  said: ListedDay[]
  weights: { date: string; weightKg: number }[]
  tape: { date: string; kind: MeasureKind; value: number }[]
  done: RecordedDay[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface EnergyRecords {
  facts: EnergyFacts
  history: { effectiveFrom: string; targets: MacroTargets }[]
  goal: Goal | null
  last: CheckIn | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface EnergyData {
  days: ModelDay[]
  lowDays: LowDay[]
  eaten: Eaten | null
  measured: Measured
  lastWeight: { date: string; kg: number } | null
  recorded: RecordedBurn | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function energyData(
  facts: EnergyFacts,
  today: string,
  targetOn: (date: string) => number | undefined,
  cfg: Pick<EnergyConfig, 'lowDayShare' | 'measuredFor'>,
): EnergyData {
  const saidBefore = facts.said.filter(({ date }) => date < today)
  const { counted, unsaid } = countedDays(facts.eaten, saidBefore, today)
  const low = lowDays(counted, unsaid, cfg.lowDayShare, targetOn)
  const last = facts.weights.at(-1)
  return {
    days: everyDay(seenDays(facts, counted, low, today), today),
    lowDays: low.filter(({ date }) => date >= addDays(today, -ENERGY_DAYS.asked)),
    eaten: lately(counted, low, today),
    measured: newestMeasured(facts.tape, addDays(today, -cfg.measuredFor)),
    lastWeight: last ? { date: last.date, kg: last.weightKg } : null,
    recorded: recordedBurn(facts.done, today),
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
    if (kind === 'waist' && date >= addDays(today, -ENERGY_DAYS.back)) add(date, { waistCm: value })
  return days
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function everyDay(seen: Map<string, Seen>, today: string): ModelDay[] {
  const [first] = [...seen.keys()].sort()
  const days: ModelDay[] = []
  if (first === undefined) return days
  for (let date = first; date <= today; date = addDays(date, 1)) days.push({ date, ...seen.get(date) })
  return days
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function lately(counted: Map<string, number>, low: LowDay[], today: string): Eaten | null {
  const doubted = new Set(low.map(({ date }) => date))
  const from = addDays(today, -ENERGY_DAYS.lowEnergy)
  const kcal = [...counted].filter(([date]) => date >= from && !doubted.has(date)).map(([, value]) => value)
  return kcal.length ? { kcal: mean(kcal), days: kcal.length } : null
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
