import { addDays } from '@/shared/utils/days'
import { openDatabase } from '@/backend/entrypoints/api/http/OpenDatabase'
import type { Stretch } from '@/shared/schemas/activity/activityTrack'
import { activities } from '@/backend/database/tables/activities'
import { TODAY } from '../clock'
import { trackOfPlaces } from './tracks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function went(userId: string, daysAgo: number[], stretch: Stretch): Promise<void> {
  const [distanceM, seconds] = stretch
  const rows = daysAgo.map((days) => ({
    userId,
    date: addDays(TODAY, -days),
    startedAt: new Date(`${addDays(TODAY, -days)}T08:00:00Z`),
    finishedAt: new Date(`${addDays(TODAY, -days)}T09:00:00Z`),
    seconds,
    data: { kind: 'foot' as const, distanceM, climbM: null, outline: [], stretches: [stretch] },
    detail: { track: trackOfPlaces({ places: 2 }), fixes: null, corrections: [], startMoved: 0, endMoved: 0 },
  }))
  await (await openDatabase.scope()).db.insert(activities).values(rows)
}
