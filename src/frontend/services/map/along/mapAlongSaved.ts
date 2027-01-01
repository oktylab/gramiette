import { ask } from '@/frontend/services/api/apiRequest'
import { activities } from '@/shared/schemas/activity/activities'
import type { AlongMap } from '@/shared/schemas/activity/activityTrack'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function mapAlongSaved(id: string): Promise<AlongMap> {
  const { fixes, readFrom } = (await ask(activities.get, { params: { id } })).item
  if (!fixes || !readFrom) return {}
  const { MapAlong } = await import('./MapAlong')
  const { ground, streets } = await new MapAlong().of(id, fixes)
  return { ground, streets }
}
