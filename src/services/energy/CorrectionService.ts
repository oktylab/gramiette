import type { ReadyEnergy } from '@/contracts/energy'
import type { ProfileInput, TargetCorrection, User } from '@/contracts/profile'
import type { TargetsInput } from '@/contracts/targets'
import { Service } from '@/core/Service'
import type { TargetRow } from '@/models/planDays'
import type { Profile } from '@/models/profiles'
import { TargetRepository } from '@/repositories/energy/TargetRepository'
import { correctedTargets } from '@/rules/energy/correctedTargets'
import { isOwnTarget, isSameFood } from '@/rules/energy/ownTarget'
import { targetRowOn } from '@/rules/energy/targetsOn'
import { ProfileService } from '@/services/profile/ProfileService'
import { CheckInService } from './CheckInService'
import { EnergyService } from './EnergyService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A fact about the person was wrong, so the target that came from it was wrong as well.
export class CorrectionService extends Service {
  private readonly checkIns = this.scope.use(CheckInService)
  private readonly energy = this.scope.use(EnergyService)
  private readonly profiles = this.scope.use(ProfileService)
  private readonly targets = this.scope.use(TargetRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  save(user: Profile, today: string, input: ProfileInput): Promise<{ user: User; target: TargetCorrection | null }> {
    return this.transaction(async (tx) => {
      const before = await tx.energy.state(user, today)
      const saved = await tx.profiles.change(user.id, input)
      const corrected = await tx.profiles.get()
      const after = await tx.energy.state(corrected, today)
      if (!before.ready || !after.ready) return { user: saved, target: null }
      const target = await tx.follow(user, before, corrected, after)
      return { user: saved, target }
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
    const from = this.standingOf(row, today)
    const source = isOwn ? 'plan' : row.source
    if (!isOwn) await this.targets.put(user.id, from.effectiveFrom, targets, source)
    return { isOwn, from, to: { ...from, targets, source } }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // As something to save: what has counted for a while counts from today on.
  private standingOf({ effectiveFrom, targets, source }: TargetRow, today: string): TargetsInput {
    return { effectiveFrom: effectiveFrom > today ? effectiveFrom : today, targets, source }
  }
}
