import { Queue } from '@/backend/core/Queue'
import { ShippedTables } from '@/backend/clients/shipped/ShippedTables'
import { CATALOGUE_UPDATE, FOODS_KEPT } from '@/backend/config/foods/foods'
import { FOOD_SOURCE_LIST } from '@/shared/config/foods/foodSources'
import type { FoodTableId } from '@/shared/enums/foodSources'
import { tablesOn } from '@/shared/calculations/foods/foodSources'
import { LICENSES } from '@/backend/config/foods/licenses'
import type { Source } from '@/shared/schemas/foods/sources'
import { Service } from '@/backend/core/Service'
import { FoodCleanupRepository } from '@/backend/repositories/foods/FoodCleanupRepository'
import { FoodTableRepository } from '@/backend/repositories/foods/FoodTableRepository'
import { RecordingService } from '@/backend/services/activity/RecordingService'
import { PhotoService } from '@/backend/services/foods/PhotoService'
import { ProfileService } from '@/backend/services/profile/ProfileService'
import { FoodService } from './FoodService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class CatalogueService extends Service {
  private readonly queue = this.scope.shared.use(Queue)
  private readonly shipped = this.scope.shared.use(ShippedTables)
  private readonly tables = this.scope.use(FoodTableRepository)
  private readonly foods = this.scope.use(FoodService)
  private readonly cleanup = this.scope.use(FoodCleanupRepository)
  private readonly photos = this.scope.use(PhotoService)
  private readonly recordings = this.scope.use(RecordingService)
  private readonly profiles = this.scope.use(ProfileService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  sources(): Source[] {
    return FOOD_SOURCE_LIST.map(({ id, name }) => ({ id, name, live: id === 'off', license: LICENSES[id] }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  change(signal?: AbortSignal): Promise<void> {
    return this.queue.inTurn(async () => {
      await this.photos.removeUnused()
      await this.recordings.removeUnused()
      await this.cleanup.removeUnusedProducts(FOODS_KEPT.unusedProductDays)
      const versions = await this.shipped.versions()
      const { settings } = await this.profiles.get()
      let isNewer = false
      for (const table of tablesOn(settings.foodSources)) {
        const version = versions[table]
        if (!version || version === (await this.tables.version(table))) continue
        await this.fill(table, version, signal)
        isNewer = true
      }
      if (isNewer) await this.foods.drawOthers()
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async fill(table: FoodTableId, version: string, signal?: AbortSignal): Promise<void> {
    await this.tables.put(table, null)
    const seen = new Set<string>()
    let steps = 0
    for await (const foods of this.shipped.foods(table, CATALOGUE_UPDATE.foodsPerStep)) {
      signal?.throwIfAborted()
      for (const { sourceId } of foods) seen.add(sourceId)
      await this.foods.save(foods, { onlyChanged: true })
      steps += 1
      if (steps % CATALOGUE_UPDATE.stepsUntilSafe === 0) await this.cleanup.checkpoint()
      await new Promise((done) => setTimeout(done, CATALOGUE_UPDATE.pauseMs))
    }
    signal?.throwIfAborted()
    await this.cleanup.removeOthers(table, seen)
    await this.cleanup.tidy()
    await this.tables.put(table, version)
  }
}
