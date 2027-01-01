import type { ActivityFillInput, ActivityUnmapped } from '@/shared/schemas/activity/activityFill'
import { Service } from '@/backend/core/Service'
import { ActivityRepository } from '@/backend/repositories/activity/ActivityRepository'
import { wayAgain } from '@/backend/utils/activity/wayAgain'
import { figuresOf } from '@/shared/calculations/activity/way/arrival'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ActivityMapService extends Service {
  private readonly activities = this.scope.use(ActivityRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  unmapped(userId: string): Promise<ActivityUnmapped[]> {
    return this.activities.unmapped(userId)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async fill(userId: string, id: string, { unmapped, way }: ActivityFillInput): Promise<ActivityUnmapped | null> {
    if (!way) {
      const row = await this.activities.changeFinished(userId, id, { unmapped })
      return this.found(row, 'activity not found')
    }
    const kept = await this.transaction(async (tx) => {
      const row = tx.found(await tx.activities.get(userId, id), 'activity not found')
      const { data, detail, finishedAt } = row
      const { fixes = null, corrections = [], readFrom } = detail ?? {}
      const isSame = JSON.stringify(corrections) === JSON.stringify(way.corrections)
      const { ground = [], track, startMoved, endMoved } = way
      const isFitting = !!readFrom || fixes?.t.length === ground.length
      if (!data || !finishedAt || !isSame || !isFitting) return null
      const known = fixes && { ...fixes, ground: ground.map((metres, i) => fixes.ground?.[i] ?? metres) }
      const times = { startedAt: new Date(way.startedAt), finishedAt: new Date(way.finishedAt), startMoved, endMoved }
      const own = { fixes: known, readFrom: readFrom ? way.readFrom : null, corrections }
      const come = { ...figuresOf(track), ...times, kind: data.kind, ...own }
      return tx.activities.changeFinished(userId, id, { ...wayAgain(row, come), unmapped })
    })
    if (kept) await this.activities.tidy()
    return kept
  }
}
