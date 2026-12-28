import { tablesOn } from '@/config/foodSources'
import type { Food } from '@/contracts/foods'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import { foodKey, type NormalizedFood } from '@/domain/food'
import { isUuid } from '@/domain/uuid'
import type { Food as StoredFood } from '@/models/foods'
import type { Profile } from '@/models/profiles'
import { FoodRepository } from '@/repositories/foods/FoodRepository'
import { foodIcon } from '@/rules/foods/foodIcon'
import { type FoodRow, foodRow } from '@/rules/foods/foodRow'
import { mergeFood } from '@/rules/foods/mergeFood'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class FoodService extends Service {
  private readonly foods = this.scope.use(FoodRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A deleted own food too: days and recipes point to it.
  async get(userId: string, id: string): Promise<Food> {
    const food = isUuid(id) ? await this.foods.get(userId, id) : null
    if (!food) throw new AppError('not_found', 'food not found')
    return this.toFood(food)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  categories({ settings }: Pick<Profile, 'settings'>): Promise<{ name: string; count: number }[]> {
    return this.foods.categories(tablesOn(settings.foodSources))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Safe to repeat. Days keep their own copy of a food, so nothing that was logged changes. `onlyChanged`: a food that
  // says the same as before is not written, and is not in the answer.
  save(
    told: NormalizedFood[],
    { importRunId = null, onlyChanged = false }: { importRunId?: number | null; onlyChanged?: boolean } = {},
  ): Promise<{ id: string; sourceId: string }[]> {
    // one statement cannot write a row twice: the last one counts
    const byKey = new Map(told.map((food) => [foodKey(food), food]))
    return this.transaction(async (tx) => {
      const rows = await tx.merged([...byKey.values()].map(foodRow))
      if (!rows.length) return []
      const now = new Date()
      const stamps = { importRunId, importedAt: now, updatedAt: now }
      const saved = await tx.foods.put(
        rows.map((row) => ({ ...row, ...stamps })),
        onlyChanged,
      )
      await tx.foods.addBarcodes(
        saved.flatMap((row) => {
          const { barcode = null, barcodeAliases = [] } = byKey.get(foodKey(row)) ?? {}
          return [...new Set([barcode, ...barcodeAliases])].flatMap((code) =>
            code ? { barcode: code, foodId: row.id } : [],
          )
        }),
      )
      return saved.map(({ id, sourceId }) => ({ id, sourceId }))
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A table says how its foods are drawn; for the others the words of this version of the app do.
  async drawOthers(): Promise<void> {
    for (const { id, name, category, icon: before } of await this.foods.ofNoTable()) {
      const icon = foodIcon(name, category)
      if (icon !== before) await this.foods.update(id, { icon })
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Public for the services whose repositories join the foods.
  toFood({ searchText: _searchText, importRunId: _importRunId, ...food }: StoredFood): Food {
    return {
      ...food,
      archivedAt: food.archivedAt?.toISOString() ?? null,
      importedAt: food.importedAt.toISOString(),
      sourceUpdatedAt: food.sourceUpdatedAt?.toISOString() ?? null,
      createdAt: food.createdAt.toISOString(),
      updatedAt: food.updatedAt.toISOString(),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async merged(told: FoodRow[]): Promise<FoodRow[]> {
    const there = new Map((await this.foods.stored(told)).map((food) => [foodKey(food), food]))
    return told.flatMap((food) => {
      const before = there.get(foodKey(food))
      return before ? (mergeFood(before, food) ?? []) : food
    })
  }
}
