import type { Break } from '@/contracts/breaks'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import { addDays } from '@/domain/days'
import type { Profile } from '@/models/profiles'
import { TargetRepository } from '@/repositories/energy/TargetRepository'
import { breakTargets } from '@/rules/energy/breakTargets'
import { breakAt, targetRowOn } from '@/rules/energy/targetsOn'
import { EnergyService } from './EnergyService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Some days at maintenance: targets that start today, and the ones of before again on the day after the last.
export class BreakService extends Service {
  private readonly energy = this.scope.use(EnergyService)
  private readonly targets = this.scope.use(TargetRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async start(user: Profile, today: string, days: number): Promise<Break | null> {
    const state = await this.energy.state(user, today)
    const before = state.current
    if (!state.ready || !before?.energy) throw new AppError('not_ready', 'Set targets first')
    if (state.break) throw new AppError('break_running', 'A maintenance week is already running')
    const during = breakTargets(before, before.energy, state.burn.maintenance)
    return this.transaction(async (tx) => {
      const source = targetRowOn(await tx.targets.list(user.id), today)?.source ?? 'manual'
      await tx.targets.put(user.id, today, during, 'break')
      await tx.targets.put(user.id, addDays(today, days), before, source)
      return breakAt(await tx.targets.list(user.id), today)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  end(userId: string, today: string): Promise<void> {
    return this.transaction(async (tx) => {
      const history = await tx.targets.list(userId)
      const after = history.find(({ effectiveFrom }) => effectiveFrom > today)
      if (!breakAt(history, today) || !after) return
      await tx.targets.remove(userId, after.id)
      await tx.targets.put(userId, today, after.targets, after.source)
    })
  }
}
