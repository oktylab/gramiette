import { useMemo } from 'react'
import { type Activity, activities } from '@/contracts/activities'
import type { ApiError } from '@/page/api/ApiError'
import { useAnswer } from '@/page/api/useAnswer'
import { type Profile, profileOf } from '@/rules/activity/profile'

interface SavedWay {
  item: Activity | null
  /** its hill and its speed, null while it is loaded */
  profile: Profile | null
  error: ApiError | null
  reload: () => Promise<void>
}

export function useSavedWay(id: string): SavedWay {
  const { data, error, reload } = useAnswer(activities.get, { params: { id } })
  const item = data?.item ?? null
  const profile = useMemo(() => item && profileOf(item.track), [item])
  return { item, profile, error, reload }
}
