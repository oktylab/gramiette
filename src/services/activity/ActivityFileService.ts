import type { ActivityFromFile, ActivityTime } from '@/contracts/activities'
import { Service } from '@/core/Service'
import { ActivityRepository } from '@/repositories/activity/ActivityRepository'
import { cameTo } from '@/rules/activity/cameTo'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Activities that come from a file, or go into one.
export class ActivityFileService extends Service {
  private readonly activities = this.scope.use(ActivityRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async times(userId: string): Promise<ActivityTime[]> {
    const rows = await this.activities.times(userId)
    return rows.map(({ id, startedAt, finishedAt }) => ({
      id,
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
    }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What the file calls it counts for more than its speed.
  async takeIn(userId: string, { id, date, kind, fromApp, fixes, ...times }: ActivityFromFile): Promise<boolean> {
    const when = { startedAt: new Date(times.startedAt), finishedAt: new Date(times.finishedAt) }
    const come = cameTo(fixes, [], when)
    if (!come) return false
    return !!(await this.activities.add({
      ...come,
      id,
      date,
      userId,
      fixes,
      fromApp,
      kind: kind ?? come.kind ?? 'foot',
    }))
  }
}
