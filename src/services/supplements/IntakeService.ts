import type { Intake, IntakeInput } from '@/contracts/intakes'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import type { SupplementIntake } from '@/models/supplementIntakes'
import { IntakeRepository } from '@/repositories/supplements/IntakeRepository'
import { StackRepository } from '@/repositories/supplements/StackRepository'
import { supplementContribution } from '@/rules/supplements/contribution'
import { snapshotOf } from '@/rules/supplements/snapshot'
import { SupplementService } from './SupplementService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class IntakeService extends Service {
  private readonly rows = this.scope.use(IntakeRepository)
  private readonly stack = this.scope.use(StackRepository)
  private readonly supplements = this.scope.use(SupplementService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(userId: string, from: string, to: string): Promise<Intake[]> {
    return (await this.rows.list(userId, from, to)).map((row) => this.toIntake(row))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // In the order they were taken.
  async day(userId: string, date: string): Promise<Intake[]> {
    return (await this.rows.day(userId, date)).map((row) => this.toIntake(row))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async save(userId: string, input: IntakeInput): Promise<Intake> {
    const { supplementId, date, servings, scheduledTime = null } = input
    const supplement = await this.supplements.get(userId, supplementId)
    const planned = await this.stack.ofSupplement(userId, supplementId)
    if (scheduledTime && (await this.rows.hasDose(userId, supplementId, date, scheduledTime)))
      throw new AppError('already_taken', 'This scheduled dose is already logged')
    const snapshot = snapshotOf(supplement)
    const { nutrients, flags } = supplementContribution(snapshot, servings)
    const row = await this.rows.add({
      userId,
      supplementId,
      date,
      takenAt: input.takenAt ? new Date(input.takenAt) : new Date(),
      scheduledTime,
      servings,
      countsTowardTotals: input.countsTowardTotals ?? planned?.countsTowardTotals ?? true,
      nutrients,
      nutrientFlags: flags,
      snapshot,
      notes: input.notes ?? null,
    })
    return this.toIntake(row)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async remove(userId: string, id: string): Promise<void> {
    if (!(await this.rows.remove(userId, id))) throw new AppError('not_found', 'intake not found')
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toIntake({ userId: _userId, ...row }: SupplementIntake): Intake {
    return { ...row, takenAt: row.takenAt.toISOString(), createdAt: row.createdAt.toISOString() }
  }
}
