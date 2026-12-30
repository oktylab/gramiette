import { tablesOn } from '@/config/foodSources'
import type { Food } from '@/contracts/foods'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import { foodKey, type NormalizedFood } from '@/domain/food'
import { isUuid } from '@/domain/text'
import type { Food as StoredFood } from '@/models/foods'
import type { Profile } from '@/models/profiles'
import { FoodRepository } from '@/repositories/foods/FoodRepository'
import { foodIcon } from '@/rules/foods/foodIcon'
import { foodRow, type FoodRow, mergeFood } from '@/rules/foods/foodRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class FoodService extends Service {
  private readonly foods = this.scope.use(FoodRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
  save(
    told: NormalizedFood[],
    { onlyChanged = false }: { onlyChanged?: boolean } = {},
  ): Promise<{ id: string; sourceId: string }[]> {
    const byKey = new Map(told.map((food) => [foodKey(food), food]))
    return this.transaction(async (tx) => {
      const rows = await tx.merged([...byKey.values()].map(foodRow))
      if (!rows.length) return []
      const now = new Date()
      const stamps = { importedAt: now, updatedAt: now }
      const saved = await tx.foods.put(
        rows.map((row) => ({ ...row, ...stamps })),
        onlyChanged,
      )
      return saved.map(({ id, sourceId }) => ({ id, sourceId }))
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async drawOthers(): Promise<void> {
    for (const { id, name, category, icon: before } of await this.foods.ofNoTable()) {
      const icon = foodIcon(name, category)
      if (icon !== before) await this.foods.update(id, { icon })
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  toFood({ searchText: _searchText, barcodes: _barcodes, ...food }: StoredFood): Food {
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
