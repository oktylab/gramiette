import { Service } from '@/core/Service'
import { OlderActivityRepository } from '@/repositories/activity/OlderActivityRepository'
import { kindOf } from '@/rules/activity/kindOf'
import { outline } from '@/rules/activity/outline'
import { stretchesOfLine } from '@/rules/activity/stretchesOfLine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The ways somebody recorded with an earlier version, with the figures that are worked out from their line today.
export class OlderActivityService extends Service {
  private readonly older = this.scope.use(OlderActivityRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Once it is done there is nothing left to find.
  async convert(): Promise<void> {
    await this.transaction(async (tx) => {
      for (const { id, track } of await tx.older.ways()) {
        const row = { kind: kindOf(track) ?? 'foot', outline: outline(track) }
        await tx.older.take(id, row, stretchesOfLine(track))
      }
      for (const { id, track } of await tx.older.unmeasured()) await tx.older.measure(id, stretchesOfLine(track))
    })
  }
}
