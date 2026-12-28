import { MODEL_VERSION } from '@/config/settings/energy'
import type { CheckIn, CheckInInput } from '@/contracts/checkIns'
import type { ReadyEnergy } from '@/contracts/energy'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import type { MacroTargets } from '@/domain/targets'
import type { NewCheckIn } from '@/models/checkIns'
import type { Profile } from '@/models/profiles'
import { TargetRepository } from '@/repositories/energy/TargetRepository'
import { isSameFood } from '@/rules/energy/ownTarget'
import { CheckInService } from './CheckInService'
import { EnergyService } from './EnergyService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class DecisionService extends Service {
  private readonly checkIns = this.scope.use(CheckInService)
  private readonly energy = this.scope.use(EnergyService)
  private readonly targets = this.scope.use(TargetRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async save(user: Profile, today: string, input: CheckInInput): Promise<CheckIn> {
    const state = await this.energy.state(user, today)
    if (!state.ready) throw new AppError('not_ready', 'Some facts about you are missing')
    const applied = this.chosen(state, input)
    const checkIn = this.recordOf(state, input, applied)
    return this.transaction(async (tx) => {
      if (applied && JSON.stringify(applied) !== JSON.stringify(state.current))
        await tx.targets.put(user.id, today, applied, isSameFood(applied, state.proposed) ? 'checkin' : 'manual')
      return tx.checkIns.save({ ...checkIn, userId: user.id })
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private chosen(state: ReadyEnergy, { action, targets }: CheckInInput): MacroTargets | null {
    if (action === 'edit' && !targets) throw new AppError('targets_required', 'Send the edited targets')
    if (action === 'skip') return null
    // the proposal is one step towards the plan, so accepting twice a day would step twice
    if (state.last?.date === state.today && state.last.status !== 'skipped')
      throw new AppError('already_checked_in', 'You already checked in today')
    return action === 'accept' ? state.proposed : { ...state.current, ...targets }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What was shown and what was chosen, so an old check-in still explains itself.
  private recordOf(
    state: ReadyEnergy,
    { action }: CheckInInput,
    applied: MacroTargets | null,
  ): Omit<NewCheckIn, 'userId'> {
    const { today, goal, burn, body, rate, advice, proposed } = state
    const { plan, trust, notes } = advice
    return {
      date: today,
      goalId: goal?.id ?? null,
      modelVersion: MODEL_VERSION,
      expenditure: burn.kcal,
      expenditureSd: burn.sd,
      tissueKg: body.tissueKg,
      waterKg: body.waterKg,
      kgPerWeek: rate.kgPerWeek,
      verdict: advice.verdict,
      previous: state.current ?? {},
      proposed,
      applied,
      basis: { ...state.basis, wanted: rate.wanted, plan, trust, notes },
      status: ({ accept: 'accepted', edit: 'edited', skip: 'skipped' } as const)[action],
    }
  }
}
