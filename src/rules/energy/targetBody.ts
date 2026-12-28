import type { BodyFatSource } from '@/domain/energy'
import { trainingsAWeek } from './dayTargets'
import type { PersonFacts } from './person'
import type { TargetBody } from './targets'

export type BodyFacts = Pick<
  PersonFacts,
  'sex' | 'calcAs' | 'birthYear' | 'heightCm' | 'lifeStage' | 'trainingDays' | 'settings'
>

export interface BodyNow {
  today: string
  body: { trendKg: number; fat: { source: BodyFatSource; pct: number } }
}

// The body that targets are worked out for, from the facts and what the engine says. Null while a fact is missing.
export function targetBody(facts: BodyFacts, { body, today }: BodyNow): TargetBody | null {
  const { sex, calcAs, birthYear, heightCm, lifeStage } = facts
  if (!sex || !birthYear || !heightCm) return null
  return {
    sex,
    calcAs,
    age: Number(today.slice(0, 4)) - birthYear,
    heightCm,
    weightKg: body.trendKg,
    lifeStage,
    trainingDays: trainingsAWeek(facts),
    measured: body.fat.source === 'bmi' ? undefined : { bodyFatPct: body.fat.pct },
  }
}
