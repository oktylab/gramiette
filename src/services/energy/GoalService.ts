import type { Goal, GoalInput } from '@/contracts/goals'
import { Service } from '@/core/Service'
import { NO_OWN_PACE, type OwnPace } from '@/domain/goals'
import type { Goal as GoalRow } from '@/models/goals'
import { ReadingRepository } from '@/repositories/body/ReadingRepository'
import { GoalRepository } from '@/repositories/energy/GoalRepository'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class GoalService extends Service {
  private readonly goals = this.scope.use(GoalRepository)
  private readonly readings = this.scope.use(ReadingRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(userId: string): Promise<{ current: Goal | null; history: Goal[] }> {
    const history = (await this.goals.list(userId)).map((row) => this.toGoal(row))
    return { current: history.find((goal) => goal.endedOn === null) ?? null, history }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async current(userId: string): Promise<Goal | null> {
    const row = await this.goals.open(userId)
    return row && this.toGoal(row)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Another direction ends the goal and starts the next. Another pace or goal weight changes the one that runs.
  save(userId: string, today: string, sent: GoalInput): Promise<Goal> {
    const { kcalPerDay = null } = sent
    const held = { ...sent, ...NO_OWN_PACE, kcalPerDay, pace: null, pctPerWeek: 0 }
    const input = sent.kind === 'maintain' ? held : sent
    return this.transaction(async (tx) => {
      const open = await tx.goals.open(userId)
      const row = open?.kind === input.kind ? await tx.change(open, input) : await tx.start(userId, today, input, open)
      return tx.toGoal(row)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private change(open: GoalRow, input: GoalInput): Promise<GoalRow> {
    return this.goals.update(open.id, {
      ...this.wayOf(input),
      pctPerWeek: input.pctPerWeek,
      targetKg: input.targetKg,
      taper: input.taper,
      startedOn: input.startedOn,
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async start(userId: string, today: string, input: GoalInput, open: GoalRow | null): Promise<GoalRow> {
    const startedOn = input.startedOn ?? today
    // a goal that never got a day to run leaves no trace
    if (open && open.startedOn >= startedOn) await this.goals.remove(open.id)
    else if (open) await this.goals.update(open.id, { endedOn: startedOn })

    const weight = await this.readings.latestWeight(userId, startedOn)
    return this.goals.add({
      userId,
      kind: input.kind,
      ...this.wayOf(input),
      pctPerWeek: input.pctPerWeek,
      targetKg: input.targetKg ?? null,
      taper: input.taper ?? true,
      startKg: weight?.kg ?? null,
      startedOn,
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What was set before and is not sent again no longer counts.
  private wayOf(input: GoalInput): OwnPace & Pick<Goal, 'pace'> {
    const { pace = null, kgPerWeek = null, reachOn = null, kcalPerDay = null } = input
    return { pace, kgPerWeek, reachOn, kcalPerDay }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toGoal({ createdAt, ...goal }: GoalRow): Goal {
    return { ...goal, createdAt: createdAt.toISOString() }
  }
}
