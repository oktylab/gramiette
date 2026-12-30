import { useEffect, useMemo } from 'react'
import { activities, type Activity } from '@/contracts/activities'
import type { ApiError } from '@/page/api/ApiError'
import { useAnswer } from '@/page/api/useAnswer'
import { openThings } from '@/page/gestures/pages/openThings'
import { type Profile, profileOf } from '@/rules/activity/profile'
import { type Correcting, useCorrecting } from './useCorrecting'
import { type Corrections, useCorrections } from './useCorrections'
import { type SavedWay, useParts } from './useParts'

interface Saved {
  item: Activity | null
  way: SavedWay | null
  profile: Profile | null
  corrections: Corrections
  correcting: Correcting
  error: ApiError | null
  reload: () => void
}

// An activity that is over, with its way as the person left it.
export function useSavedWay(id: string): Saved {
  const { data, error, reload } = useAnswer(activities.get, { params: { id } })
  const item = data?.item ?? null
  const corrections = useCorrections(id, item)
  const way = useParts(item, corrections.all)
  const correcting = useCorrecting(way, corrections)
  const { depth, close } = correcting
  // Back goes the same steps out, and then leaves the page
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `close` goes with the depth
  useEffect(() => (depth ? openThings.add(close) : undefined), [depth])
  return {
    item,
    way,
    profile: useMemo(() => way && profileOf(way.track), [way]),
    corrections,
    correcting,
    error,
    reload: () => void reload(),
  }
}
