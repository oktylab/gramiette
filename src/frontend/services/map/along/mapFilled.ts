import type { Activity } from '@/shared/schemas/activity/activities'
import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import type { ActivityFillInput } from '@/shared/schemas/activity/activityFill'
import { cameTo, recordedTimes } from '@/shared/calculations/activity/way/arrival'
import { MapAlong } from './MapAlong'
import { MapGroundAlong } from './MapGroundAlong'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Recorded = Activity & { fixes: Fixes }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function mapFilled({ fixes, ...item }: Activity): Promise<ActivityFillInput> {
  if (!fixes) return { unmapped: [], way: null }
  return item.readFrom ? readAgain({ ...item, fixes }) : withGround({ ...item, fixes })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function readAgain(item: Recorded): Promise<ActivityFillInput> {
  const along = new MapAlong()
  const fixes = await along.of(item.id, item.fixes)
  const unmapped = along.unmapped(fixes)
  const way = unmapped.length ? null : cameFrom({ ...item, fixes })
  const isNew = JSON.stringify(way?.track) !== JSON.stringify(item.track)
  return { unmapped, way: isNew ? way : null }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function withGround(item: Recorded): Promise<ActivityFillInput> {
  const { id, fixes } = item
  const along = new MapGroundAlong()
  const ground = await along.of(id, fixes)
  const unmapped = along.unmapped(fixes, ground)
  const isNew = ground?.some((metres, i) => metres !== null && typeof fixes.ground?.[i] !== 'number')
  if (!ground || !isNew) return { unmapped, way: null }
  const way = cameFrom({ ...item, fixes: { ...fixes, ground } })
  return way ? { unmapped, way: { ...way, ground } } : { unmapped: [], way: null }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function cameFrom({ fixes, corrections, ...item }: Recorded): ActivityFillInput['way'] {
  const times = { ...item, startedAt: new Date(item.startedAt), finishedAt: new Date(item.finishedAt) }
  const come = cameTo(fixes, corrections, recordedTimes(times))
  if (!come) return null
  const { track, readFrom, startedAt, finishedAt, startMoved, endMoved } = come
  const moved = { startedAt: startedAt.toISOString(), finishedAt: finishedAt.toISOString(), startMoved, endMoved }
  return { corrections, track, readFrom, ...moved }
}
