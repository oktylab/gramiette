import type { RecordOf } from '@/backend/database/tables/records'
import { NO_OWN_PACE } from '@/shared/config/energy/pace'
import type { Goal, GoalInput, GoalList, OwnPace } from '@/shared/schemas/energy/goals'
import { Service } from '@/backend/core/Service'
import { RecordRepository } from '@/backend/repositories/profile/RecordRepository'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class GoalService extends Service {
  private readonly records = this.scope.use(RecordRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(userId: string): Promise<GoalList> {
    const newestFirst = (await this.records.list(userId, ['goal'])).reverse()
    const items = newestFirst.map((row, i) => this.toGoal(row, newestFirst[i - 1]?.date ?? null))
    return { items, current: items[0] ?? null }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async current(userId: string): Promise<Goal | null> {
    const row = await this.records.latest(userId, 'goal')
    return row && this.toGoal(row, null)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  add(userId: string, today: string, sent: GoalInput): Promise<Goal> {
    const { kcalPerDay = null } = sent
    const held = { ...sent, ...NO_OWN_PACE, kcalPerDay, pace: null, pctPerWeek: 0 }
    const input = sent.kind === 'maintain' ? held : sent
    return this.transaction(async (tx) => {
      const now = await tx.records.latest(userId, 'goal')
      const row = now?.aim === input.kind ? await tx.change(now, input) : await tx.start(userId, today, input)
      return tx.toGoal(row, null)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async change(now: RecordOf<'goal'>, input: GoalInput): Promise<RecordOf<'goal'>> {
    const { userId, aim, startKg } = now
    const { pctPerWeek, targetKg = now.targetKg, taper = now.taper, startedOn = now.date } = input
    if (startedOn !== now.date) {
      await this.records.remove(userId, now.id, ['goal'])
      await this.removeFrom(userId, startedOn)
    }
    const data = { kind: 'goal', aim, startKg, targetKg, taper, pctPerWeek, ...this.wayOf(input) } as const
    return this.records.put(userId, startedOn, data)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async start(userId: string, today: string, input: GoalInput): Promise<RecordOf<'goal'>> {
    const { kind: aim, pctPerWeek, targetKg = null, taper = true, startedOn = today } = input
    await this.removeFrom(userId, startedOn)
    const startKg = (await this.records.latest(userId, 'weight', startedOn))?.value ?? null
    const data = { kind: 'goal', aim, startKg, targetKg, taper, pctPerWeek, ...this.wayOf(input) } as const
    return this.records.put(userId, startedOn, data)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private removeFrom(userId: string, from: string): Promise<void> {
    return this.records.removeDays(userId, 'goal', { from, to: '9999-12-31' })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private wayOf(input: GoalInput): OwnPace & Pick<Goal, 'pace'> {
    const { pace = null, kgPerWeek = null, reachOn = null, kcalPerDay = null } = input
    return { pace, kgPerWeek, reachOn, kcalPerDay }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toGoal(row: RecordOf<'goal'>, endedOn: string | null): Goal {
    const { id, userId, aim, pctPerWeek, startKg, targetKg, taper, date: startedOn } = row
    const { pace, kgPerWeek, reachOn, kcalPerDay } = row
    const way = { pctPerWeek, startKg, targetKg, taper, pace, kgPerWeek, reachOn, kcalPerDay }
    return { id, userId, kind: aim, ...way, startedOn, endedOn, createdAt: row.createdAt.toISOString() }
  }
}
