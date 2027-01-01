import { goals } from '@/shared/schemas/energy/goals'
import { profile } from '@/shared/schemas/profile/profile'
import { readings } from '@/shared/schemas/body/readings'
import { targets } from '@/shared/schemas/energy/targets'
import { tenths } from '@/shared/utils/numbers'
import { ask } from '@/frontend/services/api/apiRequest'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import type { SetupAnswers } from '@/frontend/features/setup/hooks/useSetupDraft'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function setupSaveSetup({
  draft,
  hasNewWeight,
  goal,
  result,
}: Pick<SetupAnswers, 'draft' | 'hasNewWeight' | 'goal' | 'result'>): Promise<void> {
  if (!result || !goal || !draft.weightKg) return
  const today = clockCalendar.localISO()
  const weight = { date: today, kind: 'weight', value: tenths(draft.weightKg) } as const
  if (hasNewWeight) await ask(readings.add, { body: weight })
  await ask(goals.add, { query: {}, body: goal })
  await ask(profile.change, { body: { settings: { ownTargets: {} } } })
  const { base } = await ask(targets.get, { params: { date: today } })
  await ask(targets.save, {
    params: { date: today },
    body: { targets: { ...base, ...result.targets }, source: 'setup' },
  })
}
