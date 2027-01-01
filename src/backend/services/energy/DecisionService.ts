import type { MacroTargets } from '@/shared/schemas/energy/targets'
import type { CheckIn, CheckInInput, CheckInRecord } from '@/shared/schemas/energy/checkIns'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { ENERGY_DAYS } from '@/backend/config/energy/energyDays'
import { AppError } from '@/shared/core/errors'
import { Service } from '@/backend/core/Service'
import type { Profile } from '@/backend/database/tables/profiles'
import { RecordRepository } from '@/backend/repositories/profile/RecordRepository'
import { checkInOf } from '@/backend/utils/energy/recordedCheckIn'
import { EnergyService } from './EnergyService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class DecisionService extends Service {
  private readonly energy = this.scope.use(EnergyService)
  private readonly records = this.scope.use(RecordRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(userId: string): Promise<CheckIn[]> {
    return (await this.records.newest(userId, 'checkIn', ENERGY_DAYS.checkIns)).map(checkInOf)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async add(user: Profile, today: string, input: CheckInInput): Promise<CheckIn> {
    const state = await this.energy.state(user, today)
    if (!state.ready) throw new AppError('not_ready', 'Some facts about you are missing')
    const applied = this.chosen(state, input)
    const checkIn = this.recordOf(state, input, applied)
    return this.transaction(async (tx) => {
      if (applied && JSON.stringify(applied) !== JSON.stringify(state.current))
        await tx.records.put(user.id, today, { kind: 'targets', targets: applied, source: 'checkin' })
      return checkInOf(await tx.records.put(user.id, today, { kind: 'checkIn', ...checkIn }))
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private chosen(state: ReadyEnergy, { action }: CheckInInput): MacroTargets | null {
    if (action === 'skip') return null
    if (state.last?.date === state.today && state.last.status !== 'skipped')
      throw new AppError('already_checked_in', 'You already checked in today')
    return state.proposed
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private recordOf(state: ReadyEnergy, { action }: CheckInInput, applied: MacroTargets | null): CheckInRecord {
    const { burn, body, rate, advice, proposed } = state
    const { plan, trust, notes } = advice
    return {
      modelVersion: 4,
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
      status: action === 'accept' ? 'accepted' : 'skipped',
    }
  }
}
