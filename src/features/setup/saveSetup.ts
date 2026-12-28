import { bodyWeights } from '@/contracts/bodyWeights'
import { goals } from '@/contracts/goals'
import { targets } from '@/contracts/targets'
import { tenths } from '@/domain/numbers'
import { ask, invalidate } from '@/page/api/ask'
import { localISO } from '@/page/format/days'
import type { Answers } from './useDraft'

// The weight, the goal and the targets, each where it belongs. What a person says about themselves is not in here.
export async function saveSetup({
  draft,
  hasNewWeight,
  goal,
  result,
}: Pick<Answers, 'draft' | 'hasNewWeight' | 'goal' | 'result'>): Promise<void> {
  if (!result || !goal || !draft.weightKg) return
  const today = localISO()
  if (hasNewWeight) await ask(bodyWeights.save, { body: { date: today, weightKg: tenths(draft.weightKg) } })
  await ask(goals.save, { query: {}, body: goal })
  // What the setup does not ask, such as sodium, stays as it was.
  const { base } = await ask(targets.get, { query: { date: today } })
  await ask(targets.save, { body: { effectiveFrom: today, targets: { ...base, ...result.targets }, source: 'setup' } })
  for (const changed of [bodyWeights, goals, targets]) invalidate(changed)
}
