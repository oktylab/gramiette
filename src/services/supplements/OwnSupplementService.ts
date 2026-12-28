import { LICENSES } from '@/config/licenses'
import type { DeletedSupplement, Supplement, SupplementInput } from '@/contracts/supplements'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import { productCode } from '@/domain/barcode'
import type { NormalizedSupplement } from '@/domain/supplements'
import { isUuid } from '@/domain/uuid'
import type { LabelledSupplement } from '@/models/supplementIngredients'
import { IntakeRepository } from '@/repositories/supplements/IntakeRepository'
import { StackRepository } from '@/repositories/supplements/StackRepository'
import { SupplementRepository } from '@/repositories/supplements/SupplementRepository'
import { labelLine } from '@/rules/supplements/labelLine'
import { SupplementService } from './SupplementService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class OwnSupplementService extends Service {
  private readonly rows = this.scope.use(SupplementRepository)
  private readonly stack = this.scope.use(StackRepository)
  private readonly intakes = this.scope.use(IntakeRepository)
  private readonly supplements = this.scope.use(SupplementService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async save(userId: string, input: SupplementInput): Promise<Supplement> {
    const id = await this.supplements.save(this.toLabel(input, crypto.randomUUID()), userId)
    return this.supplements.get(userId, id)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async update(userId: string, id: string, input: SupplementInput): Promise<Supplement> {
    const { sourceId } = await this.ownRow(userId, id)
    await this.supplements.save(this.toLabel(input, sourceId), userId)
    return this.supplements.get(userId, id)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What was taken of it stays in the diary. The answer is all that restore needs.
  remove(userId: string, id: string): Promise<DeletedSupplement> {
    return this.transaction(async (tx) => {
      const { ingredients, ...supplement } = await tx.ownRow(userId, id)
      const line = await tx.stack.ofSupplement(userId, id)
      const intakeIds = await tx.intakes.idsOf(userId, id)
      await tx.rows.remove(userId, id)
      return {
        supplement: {
          ...supplement,
          createdAt: supplement.createdAt.toISOString(),
          updatedAt: supplement.updatedAt.toISOString(),
        },
        ingredients,
        stack: line && { ...line, createdAt: line.createdAt.toISOString() },
        intakeIds,
      }
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Nothing happens when it is there already.
  restore(userId: string, { supplement, ingredients, stack, intakeIds }: DeletedSupplement): Promise<void> {
    return this.transaction(async (tx) => {
      const { id: supplementId, createdAt, updatedAt } = supplement
      const isBack = await tx.rows.restore({
        ...supplement,
        ownerId: userId,
        source: 'user',
        createdAt: new Date(createdAt),
        updatedAt: new Date(updatedAt),
      })
      if (!isBack) return
      await tx.rows.addIngredients(ingredients.map((line) => ({ ...line, supplementId })))
      if (stack) await tx.stack.restore({ ...stack, userId, supplementId, createdAt: new Date(stack.createdAt) })
      await tx.intakes.linkAgain(userId, supplementId, intakeIds)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async ownRow(userId: string, id: string): Promise<LabelledSupplement> {
    const found = isUuid(id) ? await this.rows.get(userId, id) : null
    if (!found) throw new AppError('not_found', 'supplement not found')
    if (found.ownerId !== userId)
      throw new AppError('forbidden', 'Catalogue supplements cannot be edited; add your own product instead')
    return found
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toLabel(input: SupplementInput, sourceId: string): NormalizedSupplement {
    const code = input.barcode ? productCode(input.barcode) : null
    if (input.barcode && !code) throw new AppError('invalid_barcode', 'Not a valid EAN/UPC code')
    const { servingQuantity, servingUnit } = input
    return {
      source: 'user',
      sourceId,
      brand: input.brand ?? null,
      name: input.name,
      category: input.category,
      form: input.form,
      servingQuantity,
      servingUnit,
      servingWeightG: input.servingWeightG ?? (servingUnit === 'g' ? servingQuantity : null),
      servingsPerContainer: input.servingsPerContainer ?? null,
      barcode: code?.main ?? null,
      license: LICENSES.user.id,
      attribution: 'Entered by the user from the product label',
      sourceUrl: null,
      ingredients: input.ingredients.map(labelLine),
    }
  }
}
