import { mutationOptions } from '@tanstack/react-query'
import { type CheckInInput, checkIns } from '@/shared/schemas/energy/checkIns'
import { type Goal, goals } from '@/shared/schemas/energy/goals'
import { type OwnTargets, targets, type MacroTargets, type TargetsInput } from '@/shared/schemas/energy/targets'
import { profile } from '@/shared/schemas/profile/profile'
import type { SavedGoal } from '@/shared/calculations/energy/goal'
import { ask } from '@/frontend/services/api/apiRequest'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { profileQueries } from './profileQueries'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface CheckInAnswer extends CheckInInput {
  holds?: Pick<Goal, 'targetKg'> | null | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface EnergyPlan {
  date: string
  goal: SavedGoal
  own: OwnTargets
  numbers: MacroTargets | null
  source?: TargetsInput['source']
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const energyMutations = {
  saveTargets: () =>
    mutationOptions({
      meta: { invalidates: QUERY_OUTDATES.targets },
      mutationFn: ({ date, ...body }: TargetsInput & { date: string }) => ask(targets.save, { params: { date }, body }),
    }),
  answerCheckIn: () =>
    mutationOptions({
      meta: { invalidates: QUERY_OUTDATES.checkIns },
      mutationFn: async ({ action, holds }: CheckInAnswer) => {
        const query = { date: clockCalendar.localISO() }
        await ask(checkIns.add, { query, body: { action } })
        if (holds === undefined) return
        const targetKg = holds?.targetKg ?? null
        await ask(goals.add, { query, body: { kind: 'maintain', pctPerWeek: 0, targetKg } })
      },
    }),
  savePlan: () =>
    mutationOptions({
      meta: { invalidates: [...QUERY_OUTDATES.goals, ...QUERY_OUTDATES.profile] },
      mutationFn: async ({ date, goal, own, numbers, source }: EnergyPlan) => {
        await ask(goals.add, { query: { date }, body: goal })
        const saved = await ask(profile.change, { body: { settings: { ownTargets: own } } })
        if (numbers) await ask(targets.save, { params: { date }, body: { targets: numbers, source } })
        return saved
      },
      onSettled: (saved, _error, _plan, _shown, { client }) => {
        if (saved) client.setQueryData(profileQueries.get().queryKey, saved)
      },
    }),
}
