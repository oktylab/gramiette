import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import type { CorrectedProfile, ProfileInput, TargetCorrection } from '@/shared/schemas/profile/profile'
import { Service } from '@/backend/core/Service'
import type { Profile } from '@/backend/database/tables/profiles'
import { RecordRepository } from '@/backend/repositories/profile/RecordRepository'
import { correctedTargets, isOwnTarget, isSameFood } from '@/backend/utils/energy/corrections'
import { targetRowOn } from '@/shared/calculations/energy/dayTargets'
import { ProfileService } from '@/backend/services/profile/ProfileService'
import { DecisionService } from './DecisionService'
import { EnergyService } from './EnergyService'
import { TargetService } from './TargetService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class CorrectionService extends Service {
  private readonly checkIns = this.scope.use(DecisionService)
  private readonly energy = this.scope.use(EnergyService)
  private readonly profiles = this.scope.use(ProfileService)
  private readonly records = this.scope.use(RecordRepository)
  private readonly targets = this.scope.use(TargetService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  correct(user: Profile, today: string, input: ProfileInput): Promise<CorrectedProfile> {
    return this.transaction(async (tx) => {
      const corrected = await tx.profiles.save(user.id, input)
      const records = await tx.energy.recordsOf(user.id, today)
      const before = tx.energy.stateFrom(records, user, today)
      const after = tx.energy.stateFrom(records, corrected, today)
      const target = before.ready && after.ready ? await tx.follow(user, before, corrected, after) : null
      return { user: tx.profiles.toUser(corrected), target }
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async follow(
    user: Profile,
    before: ReadyEnergy,
    corrected: Profile,
    after: ReadyEnergy,
  ): Promise<TargetCorrection | null> {
    const { today } = before
    const row = targetRowOn(await this.targets.list(user.id), today)
    const targets = row && correctedTargets(row.targets, { user, state: before }, { user: corrected, state: after })
    if (!row || !targets) return null

    const isOwn = isOwnTarget(row, await this.checkIns.list(user.id), before.planned)
    if (isOwn && isSameFood(row.targets, targets)) return null
    const effectiveFrom = row.effectiveFrom > today ? row.effectiveFrom : today
    const from = { targets: row.targets, source: row.source }
    const source = isOwn ? 'plan' : row.source
    if (!isOwn) await this.records.put(user.id, effectiveFrom, { kind: 'targets', targets, source })
    return { isOwn, effectiveFrom, from, to: { targets, source } }
  }
}
