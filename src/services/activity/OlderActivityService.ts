import { Service } from '@/core/Service'
import { OlderActivityRepository } from '@/repositories/activity/OlderActivityRepository'
import { stretchesOfLine } from '@/rules/activity/line/fixes'
import { kindOf } from '@/rules/activity/line/kindOf'
import { outline } from '@/rules/activity/line/outline'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class OlderActivityService extends Service {
  private readonly older = this.scope.use(OlderActivityRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
