import type { Draft } from './draft/draft'
import type { Step } from './useSteps'

// A question that one tap answers, and nothing has answered yet.
export function isOpen(step: Step, { sex, everyday, goal }: Draft): boolean {
  if (step === 'sex') return !sex
  if (step === 'day') return !everyday
  return step === 'goal' && !goal
}
