import type { DaySwap, DayTargets, SwappedDay, Targets, TargetsInput } from '@/contracts/targets'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import type { MacroTargets } from '@/domain/targets'
import type { TargetRow } from '@/models/nutritionTargets'
import type { Profile } from '@/models/profiles'
import { TargetRepository } from '@/repositories/energy/TargetRepository'
import { ProfileRepository } from '@/repositories/profile/ProfileRepository'
import { scheduledKind, targetsOfDay, withSwap } from '@/rules/energy/dayTargets'
import { isSameFood } from '@/rules/energy/ownTarget'
import { targetRowOn, targetsOn } from '@/rules/energy/targetsOn'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class TargetService extends Service {
  private readonly profiles = this.scope.use(ProfileRepository)
  private readonly targets = this.scope.use(TargetRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async on(user: Profile, date: string): Promise<DayTargets> {
    const history = await this.targets.list(user.id)
    const base = targetsOn(history, date)
    const { targets, ...day } = targetsOfDay(user.settings, base, date)
    return {
      current: targets,
      base,
      day,
      history: history.map((row) => this.toTargets(row)),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // For whoever needs many days: what counts on each of them, training and rest included.
  async resolver(user: Profile): Promise<(date: string) => MacroTargets | null> {
    const history = await this.targets.list(user.id)
    return (date) => targetsOfDay(user.settings, targetsOn(history, date), date).targets
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  save(userId: string, { effectiveFrom, targets, source = 'manual', replaceUntil }: TargetsInput): Promise<Targets> {
    return this.transaction(async (tx) => {
      if (replaceUntil && replaceUntil > effectiveFrom)
        await tx.targets.removeBetween(userId, effectiveFrom, replaceUntil)
      const before = targetRowOn(await tx.targets.list(userId), effectiveFrom)
      // salt or water beside calories of the app do not make those the person's
      const isKept = source === 'manual' && before && isSameFood(before.targets, targets)
      return tx.toTargets(await tx.targets.put(userId, effectiveFrom, targets, isKept ? before.source : source))
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async swapDay(user: Profile, { date, kind }: DaySwap): Promise<SwappedDay> {
    const { settings } = user
    const scheduled = scheduledKind(settings.dayTargets, date)
    if (!scheduled) throw new AppError('no_schedule', 'Training days are off or follow your own week')
    const daySwaps = withSwap(settings, date, kind)
    await this.profiles.update(user.id, { settings: { ...settings, daySwaps } })
    const swap = daySwaps[date]
    return { training: (swap ?? scheduled) === 'train', swapped: swap !== undefined }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toTargets({ id, userId, effectiveFrom, targets, source, createdAt }: TargetRow): Targets {
    return { id, userId, effectiveFrom, targets, source, createdAt: createdAt.toISOString() }
  }
}
