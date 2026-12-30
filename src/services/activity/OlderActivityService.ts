import { Service } from '@/core/Service'
import { OlderActivityRepository } from '@/repositories/activity/OlderActivityRepository'
import { kindOf } from '@/rules/activity/kindOf'
import { measureTrack } from '@/rules/activity/measureTrack'
import { outline } from '@/rules/activity/outline'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The ways somebody recorded with 1.1, which had kinds that are gone and kept no drawing of the way.
export class OlderActivityService extends Service {
  private readonly older = this.scope.use(OlderActivityRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Once it is done there is nothing left to find.
  async convert(): Promise<void> {
    await this.transaction(async (tx) => {
      for (const { id, track } of await tx.older.ways()) {
        const { bySlope } = measureTrack(track)
        await tx.older.take(id, { kind: kindOf(track) ?? 'walk', outline: outline(track), bySlope })
      }
    })
  }
}
