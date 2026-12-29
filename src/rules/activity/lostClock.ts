import type { ActivityClock } from '@/domain/activity'
import { SECOND_MS } from '@/domain/days'
import { stopped } from './clock'

// The clock of a route whose recorder died: it stands where the last place was known, because nobody knows what came after.
export function lostClock(
  clock: ActivityClock & { startedAt: string },
  lastPlaceAt: number | undefined,
): ActivityClock {
  const { seconds, goingSince, startedAt } = clock
  const last = new Date(Date.parse(startedAt) + (lastPlaceAt ?? 0) * SECOND_MS)
  return stopped({ seconds, goingSince }, last)
}
