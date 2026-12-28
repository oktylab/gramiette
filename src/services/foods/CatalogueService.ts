import { CatalogueQueue } from '@/clients/CatalogueQueue'
import { ShippedTables } from '@/clients/ShippedTables'
import { CATALOGUE_UPDATE, UNUSED_PRODUCT_DAYS } from '@/config/foods'
import { FOOD_SOURCE_LIST, type FoodTableId, tablesOn } from '@/config/foodSources'
import { LICENSES } from '@/config/licenses'
import type { Source } from '@/contracts/sources'
import { Service } from '@/core/Service'
import { FoodCleanupRepository } from '@/repositories/foods/FoodCleanupRepository'
import { ImportRunRepository } from '@/repositories/foods/ImportRunRepository'
import { PhotoService } from '@/services/photos/PhotoService'
import { ProfileService } from '@/services/profile/ProfileService'
import { FoodService } from './FoodService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class CatalogueService extends Service {
  private readonly queue = this.scope.shared.use(CatalogueQueue)
  private readonly shipped = this.scope.shared.use(ShippedTables)
  private readonly runs = this.scope.use(ImportRunRepository)
  private readonly foods = this.scope.use(FoodService)
  private readonly cleanup = this.scope.use(FoodCleanupRepository)
  private readonly photos = this.scope.use(PhotoService)
  private readonly profiles = this.scope.use(ProfileService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  sources(): Source[] {
    return [
      ...FOOD_SOURCE_LIST.map(({ id, name }) => ({ id, name, live: id === 'off', license: LICENSES[id] })),
      { id: 'dsld', name: 'NIH Dietary Supplement Label Database', live: true, license: LICENSES.dsld },
    ]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  update(signal?: AbortSignal): Promise<void> {
    return this.queue.inTurn(async () => {
      await this.photos.removeUnused()
      // Origin: OpenNutriTracker, GPL-3.0. That products nobody used go after a while.
      await this.cleanup.removeUnusedProducts(UNUSED_PRODUCT_DAYS)
      const versions = await this.shipped.versions()
      const { settings } = await this.profiles.get()
      let isNewer = false
      for (const table of tablesOn(settings.foodSources)) {
        const version = versions[table]
        if (!version || version === (await this.runs.version(table))) continue
        await this.fill(table, version, signal)
        isNewer = true
      }
      if (isNewer) await this.foods.drawOthers()
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // It can be cut off at any step: the table counts as here only after the last one, and is gone through again.
  private async fill(table: FoodTableId, version: string, signal?: AbortSignal): Promise<void> {
    const run = await this.runs.begin(table)
    const seen = new Set<string>()
    let written = 0
    let steps = 0
    for await (const foods of this.shipped.foods(table, CATALOGUE_UPDATE.foodsPerStep)) {
      signal?.throwIfAborted()
      for (const { sourceId } of foods) seen.add(sourceId)
      written += (await this.foods.save(foods, { importRunId: run, onlyChanged: true })).length
      steps += 1
      if (steps % CATALOGUE_UPDATE.stepsUntilSafe === 0) await this.cleanup.checkpoint()
      await new Promise((done) => setTimeout(done, CATALOGUE_UPDATE.pauseMs))
    }
    signal?.throwIfAborted()
    const removed = await this.cleanup.removeOthers(table, seen)
    await this.cleanup.tidy()
    await this.runs.finish(run, version, { read: seen.size, written, removed })
  }
}
