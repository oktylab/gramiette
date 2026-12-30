import { bodyProblem, type BodyField, type Draft, goalProblem, type Problem } from './draft/draft'
import type { Step } from './useSteps'

// What each step asks for. Only its own question is judged there.
const ASKS: Partial<Record<Step, BodyField>> = { birth: 'birthYear', height: 'heightCm', weight: 'weightKg' }

export function problemOf(step: Step, draft: Draft): Problem | null {
  if (step === 'target') return goalProblem(draft)
  const found = bodyProblem(draft)
  return found && found.field === ASKS[step] ? found : null
}
