import type { FoodRow } from '@/backend/database/tables/foods'
import { tablesOn } from '@/shared/calculations/foods/foodSources'
import type { Food } from '@/shared/schemas/foods/foods'

import { Service } from '@/backend/core/Service'
import { type NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import { isUuid } from '@/shared/utils/text'
import type { Profile } from '@/backend/database/tables/profiles'
import { FoodRepository } from '@/backend/repositories/foods/FoodRepository'
import { foodIcons } from '@/shared/calculations/foods/FoodIcons'
import { foodRow, mergeFood, foodKey, type FoodToStore } from '@/backend/utils/foods/foodRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class FoodService extends Service {
  private readonly foods = this.scope.use(FoodRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async get(userId: string, id: string): Promise<Food> {
    const food = isUuid(id) ? await this.foods.get(userId, id) : null
    return this.toFood(this.found(food, 'food not found'))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async listSome(userId: string, ids: string[]): Promise<Food[]> {
    return ids.length ? (await this.foods.visible(userId, ids)).map((row) => this.toFood(row)) : []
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
    for (const { id, name, category, icon: before } of await this.foods.listWithoutTable()) {
      const icon = foodIcons.of(name, category)
      if (icon !== before) await this.foods.change(id, { icon })
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  toFood({ searchText: _searchText, barcodes: _barcodes, ...food }: FoodRow): Food {
    return {
      ...food,
      archivedAt: food.archivedAt?.toISOString() ?? null,
      importedAt: food.importedAt.toISOString(),
      sourceUpdatedAt: food.sourceUpdatedAt?.toISOString() ?? null,
      ...this.stampsOf(food),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async merged(told: FoodToStore[]): Promise<FoodToStore[]> {
    const there = new Map((await this.foods.stored(told)).map((food) => [foodKey(food), food]))
    return told.flatMap((food) => {
      const before = there.get(foodKey(food))
      return before ? (mergeFood(before, food) ?? []) : food
    })
  }
}
