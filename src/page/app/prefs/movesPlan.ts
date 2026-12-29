import type { ProfileInput } from '@/contracts/profile'

// What the plan rests on, and with it the target of a day.
const PLAN_FACTS = [
  'sex',
  'calcAs',
  'birthYear',
  'heightCm',
  'everyday',
  'trainingDays',
  'activityFactor',
  'measuredRestingKcal',
  'lifeStage',
] as const satisfies readonly (keyof ProfileInput)[]

export function movesPlan({ settings = {}, ...facts }: ProfileInput): boolean {
  return PLAN_FACTS.some((name) => name in facts) || 'energyModel' in settings
}
