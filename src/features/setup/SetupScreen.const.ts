import { bodyProblem, type Draft, goalProblem, type Problem } from './draft/draft'
import type { Step } from './useSteps'

export const problemOf: Partial<Record<Step, (draft: Draft) => Problem | null>> = {
  body: bodyProblem,
  goal: goalProblem,
}
