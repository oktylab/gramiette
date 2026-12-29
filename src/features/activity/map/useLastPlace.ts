import { useEffect } from 'react'
import { z } from 'zod'
import { StoredValue } from '@/page/storage/StoredValue'
import { useStoredValue } from '@/page/storage/useStoredValue'
import type { Place } from '@/rules/activity/distance'

const Known = z.object({ place: z.object({ lat: z.number(), lon: z.number() }).nullable().default(null) })
const stored = new StoredValue('portion.lastPlace', Known)

// Where the last route was, so that the map opens there and not over the sea. It is written when a route ends.
export function useLastPlace(now: Place | null): Place | null {
  const { place } = useStoredValue(stored)
  useEffect(
    () => () => {
      if (now) stored.change({ place: now })
    },
    [now],
  )
  return place
}
