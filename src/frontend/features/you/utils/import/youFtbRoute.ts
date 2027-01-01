import { z } from 'zod'
import type { YouFtbActivity } from '@/frontend/features/you/schemas/youFtbActivity'
import { type YouFileRoute, kindNamed } from './youFileRoute'
import { youFixesOfPlaces } from './youFixesOfPlaces'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function youFtbRoute({ workout, pauses, samples }: YouFtbActivity): YouFileRoute {
  const { uuid, start, end, workoutTypeId, distance = null } = workout
  const places = [...(samples ?? [])]
    .sort((one, other) => one.timestamp - other.timestamp)
    .map(({ timestamp, latitude, longitude, elevation, elevationMSL }) => ({
      at: timestamp,
      lat: latitude,
      lon: longitude,
      h: elevationMSL || elevation || null,
    }))
  const ends = (pauses ?? [])
    .filter(({ userInitiated }) => userInitiated !== false)
    .map(({ endDate }) => endDate)
    .sort((one, other) => one - other)
  const pieces = [0, ...ends].map((from, i) => places.filter(({ at }) => at >= from && at < (ends[i] ?? Infinity)))
  return {
    id: z.guid().safeParse(uuid).data ?? null,
    start,
    end,
    kind: kindNamed(workoutTypeId ?? ''),
    distanceM: distance,
    fixes: youFixesOfPlaces(pieces, start),
    own: {},
  }
}
