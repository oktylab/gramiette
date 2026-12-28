import type { ReadyEnergy } from '@/contracts/energy'
import type { ProfileInput, TargetCorrection, User } from '@/contracts/profile'
import type { TargetsInput } from '@/contracts/targets'
import { Service } from '@/core/Service'
import type { TargetRow } from '@/models/nutritionTargets'
import type { Profile } from '@/models/profiles'
import { TargetRepository } from '@/repositories/energy/TargetRepository'
import { breakTargets } from '@/rules/energy/breakTargets'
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
  // In a maintenance week the target that comes back after it is the one that follows, and the week goes with it.
  private async follow(
    user: Profile,
    before: ReadyEnergy,
    corrected: Profile,
    after: ReadyEnergy,
  ): Promise<TargetCorrection | null> {
    const { today } = before
    const history = await this.targets.list(user.id)
    const now = targetRowOn(history, today)
    const row = before.break ? history.find(({ effectiveFrom }) => effectiveFrom > today) : now
    const targets = row && correctedTargets(row.targets, { user, state: before }, { user: corrected, state: after })
    if (!now || !row || !targets) return null

    const isOwn = isOwnTarget(row, await this.checkIns.list(user.id), before.planned)
    if (isOwn && isSameFood(row.targets, targets)) return null
    const from = [this.standingOf(row, today)]
    const to: TargetsInput[] = [{ ...this.standingOf(row, today), targets, source: isOwn ? 'plan' : row.source }]
    if (row !== now && targets.energy) {
      from.push(this.standingOf(now, today))
      const during = breakTargets(targets, targets.energy, after.burn.maintenance)
      to.push({ effectiveFrom: today, targets: during, source: 'break' })
    }
    if (!isOwn)
      for (const { effectiveFrom, targets: next, source = 'plan' } of to)
        await this.targets.put(user.id, effectiveFrom, next, source)
    return { isOwn, to, from }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // As something to save: what has counted for a while counts from today on.
  private standingOf({ effectiveFrom, targets, source }: TargetRow, today: string): TargetsInput {
    return { effectiveFrom: effectiveFrom > today ? effectiveFrom : today, targets, source }
  }
}
