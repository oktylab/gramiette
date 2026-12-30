import { z } from 'zod'
import type { FileRoute } from './FileRoute'
import { fixesOfPlaces } from './fixesOfPlaces'
import { kindNamed } from './kindNamed'

const Figure = z.number().nullish()

// One activity of an .ftb file, as far as it is read here. Moments are in ms.
export const FtbActivity = z.object({
  workout: z.object({
    uuid: z.string().nullish(),
    start: z.number(),
    end: z.number(),
    workoutTypeId: z.string().nullish(),
    distance: z.number().nullish(),
  }),
  pauses: z.array(z.object({ endDate: z.number(), userInitiated: z.boolean().nullish() })).nullish(),
  samples: z
    .array(
      z.object({
        timestamp: z.number(),
        latitude: z.number(),
        longitude: z.number(),
        elevation: Figure,
        elevationMSL: Figure,
      }),
    )
    .nullish(),
})
type FtbActivity = z.infer<typeof FtbActivity>

export function ftbRoute({ workout, pauses, samples }: FtbActivity): FileRoute {
  const { uuid, start, end, workoutTypeId, distance = null } = workout
  const places = [...(samples ?? [])]
    .sort((one, other) => one.timestamp - other.timestamp)
    .map(({ timestamp, latitude, longitude, elevation, elevationMSL }) => ({
      at: timestamp,
      lat: latitude,
      lon: longitude,
      h: elevationMSL || elevation || null,
    }))
  // the other app also stops by itself when somebody is slow, and its distance goes on over that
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
    fixes: fixesOfPlaces(pieces, start),
  }
}
