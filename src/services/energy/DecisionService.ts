import { MODEL_VERSION } from '@/config/settings/energy'
import type { CheckIn, CheckInInput } from '@/contracts/checkIns'
import type { ReadyEnergy } from '@/contracts/energy'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import type { CheckInRecord } from '@/domain/energy'
import type { MacroTargets } from '@/domain/targets'
import type { Profile } from '@/models/profiles'
import { CheckInRepository } from '@/repositories/energy/CheckInRepository'
import { TargetRepository } from '@/repositories/energy/TargetRepository'
import { isSameFood } from '@/rules/energy/ownTarget'
import { EnergyService } from './EnergyService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class DecisionService extends Service {
  private readonly checkIns = this.scope.use(CheckInRepository)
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
      return tx.checkIns.put(user.id, today, checkIn)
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
  private recordOf(state: ReadyEnergy, { action }: CheckInInput, applied: MacroTargets | null): CheckInRecord {
    const { burn, body, rate, advice, proposed } = state
    const { plan, trust, notes } = advice
    return {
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
