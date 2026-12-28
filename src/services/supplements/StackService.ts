import type { StackChange, StackInput, StackItem } from '@/contracts/stack'
import type { StackLine } from '@/contracts/stackLine'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import { dayOf } from '@/domain/days'
import type { PastPlan } from '@/domain/supplements'
import type { Profile } from '@/models/profiles'
import type { UserSupplement } from '@/models/userSupplements'
import { IntakeRepository } from '@/repositories/supplements/IntakeRepository'
import { StackRepository } from '@/repositories/supplements/StackRepository'
import { SupplementRepository } from '@/repositories/supplements/SupplementRepository'
import { dueOn } from '@/rules/supplements/dueOn'
import { filledDoses } from '@/rules/supplements/filledDoses'
import { pastAfter } from '@/rules/supplements/pastAfter'
import { planOn } from '@/rules/supplements/planOn'
import { SupplementService } from './SupplementService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The supplements a person takes, with their schedule.
export class StackService extends Service {
  private readonly rows = this.scope.use(StackRepository)
  private readonly intakes = this.scope.use(IntakeRepository)
  private readonly labels = this.scope.use(SupplementRepository)
  private readonly supplements = this.scope.use(SupplementService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(userId: string, date: string): Promise<StackItem[]> {
    const rows = await this.rows.list(userId)
    const labelled = await this.labels.labelled(rows.map(({ supplement }) => supplement))
    const byId = new Map(labelled.map((supplement) => [supplement.id, supplement]))
    const intakes = await this.intakes.day(userId, date)
    return rows.flatMap(({ item }) => {
      const supplement = byId.get(item.supplementId)
      if (!supplement) return []
      const taken = intakes.filter(({ supplementId }) => supplementId === item.supplementId)
      const { active, schedule } = planOn(item, date)
      const due = active && schedule && dueOn(schedule, date) ? schedule : { times: [], servings: 0 }
      const filled = filledDoses(due.times, taken)
      const doses = due.times.map((time, index) => ({
        time,
        servings: due.servings,
        taken: filled[index] !== undefined,
      }))
      return {
        ...this.toLine(item),
        supplement: this.supplements.toSupplement(supplement),
        today: { doses, intakeCount: taken.length },
      }
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async save(user: Profile, { schedule = null, notes = null, ...input }: StackInput): Promise<StackLine> {
    await this.supplements.get(user.id, input.supplementId)
    const line = { ...input, userId: user.id, schedule, notes, active: true }
    const before = await this.rows.ofSupplement(user.id, input.supplementId)
    return this.toLine(await this.rows.put({ ...line, past: before ? this.pastOf(user, before, line) : [] }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async update(user: Profile, id: string, change: StackChange): Promise<StackLine> {
    const before = await this.rows.get(user.id, id)
    const row = before && (await this.rows.update(user.id, id, { ...change, past: this.pastOf(user, before, change) }))
    if (!row) throw new AppError('not_found', 'stack item not found')
    return this.toLine(row)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async remove(userId: string, id: string): Promise<void> {
    if (!(await this.rows.remove(userId, id))) throw new AppError('not_found', 'stack item not found')
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async restore(userId: string, { createdAt, ...line }: StackLine): Promise<void> {
    await this.supplements.get(userId, line.supplementId)
    await this.rows.restore({ ...line, userId, createdAt: new Date(createdAt) })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The days before today keep the plan they had.
  private pastOf(user: Profile, before: UserSupplement, change: StackChange): PastPlan[] {
    const { dayStartHour } = user.settings
    const { schedule = before.schedule, active = before.active } = change
    const days = { since: dayOf(before.createdAt, dayStartHour), today: dayOf(new Date(), dayStartHour) }
    return pastAfter(before, { schedule, active }, days)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toLine(row: UserSupplement): StackLine {
    return { ...row, createdAt: row.createdAt.toISOString() }
  }
}
