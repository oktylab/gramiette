import type { DayTargets, Targets, TargetsInput } from '@/contracts/targets'
import { Service } from '@/core/Service'
import type { MacroTargets } from '@/domain/targets'
import type { TargetRow } from '@/models/planDays'
import type { Profile } from '@/models/profiles'
import { TargetRepository } from '@/repositories/energy/TargetRepository'
import { targetsOfDay } from '@/rules/energy/weekdays'
import { targetRowOn, targetsOn } from '@/rules/energy/targetsOn'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class TargetService extends Service {
  private readonly targets = this.scope.use(TargetRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async on(user: Profile, date: string): Promise<DayTargets> {
    const history = await this.targets.list(user.id)
    const base = targetsOn(history, date)
    const { targets, delta } = targetsOfDay(user.settings.weekdayKcal, base, date)
    return {
      current: targets,
      base,
      delta,
      history: history.map((row) => this.toTargets(row)),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // For whoever needs many days: what counts on each of them, weekdays included.
  async resolver(user: Profile): Promise<(date: string) => MacroTargets | null> {
    const history = await this.targets.list(user.id)
    return (date) => targetsOfDay(user.settings.weekdayKcal, targetsOn(history, date), date).targets
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  save(userId: string, { effectiveFrom, targets, source = 'manual' }: TargetsInput): Promise<Targets> {
    return this.transaction(async (tx) => {
      const before = targetRowOn(await tx.targets.list(userId), effectiveFrom)
      // a macro, salt or water beside calories of the app does not make those the person's
      const isKept = source === 'manual' && before && before.targets.energy === targets.energy
      return tx.toTargets(await tx.targets.put(userId, effectiveFrom, targets, isKept ? before.source : source))
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toTargets({ id, userId, effectiveFrom, targets, source, createdAt }: TargetRow): Targets {
    return { id, userId, effectiveFrom, targets, source, createdAt: createdAt.toISOString() }
  }
}
