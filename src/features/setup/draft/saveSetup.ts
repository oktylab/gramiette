import { goals } from '@/contracts/goals'
import { profile } from '@/contracts/profile'
import { readings } from '@/contracts/readings'
import { targets } from '@/contracts/targets'
import { tenths } from '@/domain/numbers'
import { invalidate } from '@/page/api/invalidate'
import { ask } from '@/page/api/request'
import { localISO } from '@/page/format/days'
import type { Answers } from './useDraft'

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
  await ask(profile.change, { body: { settings: { ownTargets: {} } } })
  const { base } = await ask(targets.get, { query: { date: today } })
  await ask(targets.save, { body: { effectiveFrom: today, targets: { ...base, ...result.targets }, source: 'setup' } })
  for (const changed of [profile, readings, goals, targets]) invalidate(changed)
}
