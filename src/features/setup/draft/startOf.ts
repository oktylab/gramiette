import { tenths } from '@/domain/numbers'
import type { Step } from '@/features/setup/useSteps'
import { leastHealthyKg } from '@/rules/energy/goal'
import type { Draft } from './draft'

const AGE = 30
const HEIGHT_CM = 170
const WEIGHT_KG = 70
// A goal weight to begin with, as a share of the weight now.
const LESS = 0.93
const MORE = 1.05

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where the ruler of a step stands before it is moved. Whoever goes on takes the number that is shown.
export function startOf(step: Step, draft: Draft): Partial<Draft> {
  const { birthYear, heightCm, weightKg, targetKg } = draft
  if (step === 'birth') return { birthYear: birthYear ?? new Date().getFullYear() - AGE }
  if (step === 'height') return { heightCm: heightCm ?? HEIGHT_CM }
  if (step === 'weight') return { weightKg: weightKg ?? WEIGHT_KG }
  if (step === 'target') return { targetKg: targetKg ?? goalWeight(draft) }
  return {}
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function goalWeight({ goal, weightKg, heightCm }: Draft): number {
  const now = weightKg ?? WEIGHT_KG
  if (goal === 'gain') return Math.round(now * MORE)
  return tenths(Math.min(now - 1, Math.max(Math.round(now * LESS), Math.ceil(leastHealthyKg(heightCm ?? HEIGHT_CM)))))
}
