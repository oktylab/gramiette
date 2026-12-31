import type { FoodRow, NewFoodRow } from '@/backend/database/tables/foods'
import { LICENSES } from '@/backend/config/foods/licenses'
import type { Food, LoggedFood, OwnFoodInput } from '@/shared/schemas/foods/foods'
import { AppError } from '@/shared/core/errors'
import { Service } from '@/backend/core/Service'
import { productCode } from '@/shared/utils/barcode'
import type { FoodScores } from '@/shared/schemas/foods/food'
import { cleanNutrients, completeness } from '@/shared/calculations/nutrients/nutrientMap'
import { searchKey } from '@/shared/utils/text'
import { FoodRepository } from '@/backend/repositories/foods/FoodRepository'
import { foodIcons } from '@/shared/calculations/foods/FoodIcons'
import { energyLooksInconsistent } from '@/backend/utils/nutrients/plausible'
import { LoggedFoodService } from '@/backend/services/diary/LoggedFoodService'
import { FoodService } from './FoodService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class OwnFoodService extends Service {
  private readonly loggedFoods = this.scope.use(LoggedFoodService)
  private readonly rows = this.scope.use(FoodRepository)
  private readonly foods = this.scope.use(FoodService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(userId: string): Promise<LoggedFood[]> {
    return this.loggedFoods.withLast(userId, await this.rows.listOwn(userId))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  add(userId: string, input: OwnFoodInput): Promise<Food> {
    return this.transaction(async (tx) => {
      const codes = await tx.freeCodes(userId, input)
      const food = await tx.rows.add({
        ...tx.toRow(input, codes),
        source: 'user',
        sourceId: crypto.randomUUID(),
        scores: await tx.allergensOf(userId, input.copyOf),
        license: LICENSES.user.id,
        attribution: LICENSES.user.attribution,
        createdBy: userId,
      })
      return tx.foods.toFood(food)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  save(userId: string, id: string, input: OwnFoodInput): Promise<Food> {
    return this.transaction(async (tx) => {
      const before = await tx.ownRow(userId, id)
      if (before.recipe) throw new AppError('not_found', 'No food of yours with this id')
      const codes = await tx.freeCodes(userId, input, id)
      const ingredientsText = input.ingredientsText ?? before.ingredientsText
      const row = tx.toRow({ ...input, ingredientsText }, codes)
      const food = await tx.rows.change(id, { ...row, updatedAt: new Date() })
      return tx.foods.toFood(food)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async remove(userId: string, id: string): Promise<void> {
    await this.ownRow(userId, id)
    await this.rows.change(id, { archivedAt: new Date() })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async restore(userId: string, id: string): Promise<Food> {
    const food = await this.foods.get(userId, id)
    if (food.createdBy !== userId) throw new AppError('not_found', 'food not found')
    if (!food.archivedAt) return food
    const code = food.barcode ? productCode(food.barcode) : null
    const taken = code && (await this.rows.byBarcode(userId, code.keys))
    if (taken?.createdBy === userId) this.refuseBarcode(taken.id)
    return this.foods.toFood(await this.rows.change(id, { archivedAt: null }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async ownRow(userId: string, id: string): Promise<FoodRow> {
    return this.found(await this.rows.own(userId, id), 'No food of yours with this id')
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async freeCodes(userId: string, { barcode, copyOf }: OwnFoodInput, id?: string): Promise<string[]> {
    if (!barcode) return []
    const code = productCode(barcode)
    if (!code) throw new AppError('invalid_barcode', 'That barcode is not a valid EAN/UPC code')
    const there = await this.rows.byBarcode(userId, code.keys)
    const isOriginal = copyOf && there?.createdBy !== userId
    if (there && there.id !== id && !isOriginal) this.refuseBarcode(there.id)
    return code.keys
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async allergensOf(userId: string, copyOf: OwnFoodInput['copyOf']): Promise<FoodScores> {
    const original = copyOf ? await this.rows.get(userId, copyOf) : null
    const { allergens, traces } = original?.scores ?? {}
    return { ...(allergens && { allergens }), ...(traces && { traces }) }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private refuseBarcode(foodId: string): never {
    throw new AppError('barcode_exists', 'A product with this barcode already exists', { foodId })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toRow(
    input: OwnFoodInput,
    barcodes: string[],
  ): Omit<NewFoodRow, 'source' | 'sourceId' | 'license' | 'attribution'> {
    const { name, brand = null, category = null, density = null, basisUnit } = input
    const { nutrientFlags = {}, ingredientsText = null, imageUrl = null } = input
    const nutrients = cleanNutrients(input.nutrients)
    if (nutrients.energy === undefined) throw new AppError('energy_required', 'Energy (kcal) is required')
    const servings = input.servings.map((serving, i) => ({ ...serving, id: serving.id ?? `s${i + 1}` }))
    const typed = { name, brand, category, density, basisUnit, nutrients, nutrientFlags, servings }
    const packageQuantity = input.packageQuantity ?? null
    return {
      ...typed,
      barcode: barcodes[0] ?? null,
      barcodes,
      packageQuantity,
      packageUnit: packageQuantity ? basisUnit : null,
      ingredientsText,
      defaultServingId: servings[0]?.id ?? null,
      imageUrl,
      imageLicense: null,
      icon: input.icon ?? foodIcons.of(name, category),
      searchText: searchKey(name, brand),
      completeness: completeness(nutrients),
      qualityFlags: energyLooksInconsistent(nutrients) ? ['energy_inconsistent'] : [],
    }
  }
}
