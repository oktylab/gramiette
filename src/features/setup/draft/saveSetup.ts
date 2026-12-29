import { readings } from '@/contracts/readings'
import { goals } from '@/contracts/goals'
import { profile } from '@/contracts/profile'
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
  const weight = { date: today, kind: 'weight', value: tenths(draft.weightKg) } as const
  if (hasNewWeight) await ask(readings.save, { body: weight })
  await ask(goals.save, { query: {}, body: goal })
  // numbers typed over an earlier plan are not of this one
  await ask(profile.change, { body: { settings: { ownTargets: {} } } })
  // What the setup does not ask, such as sodium, stays as it was.
  const { base } = await ask(targets.get, { query: { date: today } })
  await ask(targets.save, { body: { effectiveFrom: today, targets: { ...base, ...result.targets }, source: 'setup' } })
  for (const changed of [profile, readings, goals, targets]) invalidate(changed)
}
