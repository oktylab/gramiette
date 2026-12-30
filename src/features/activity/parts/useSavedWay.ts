import { useEffect, useMemo } from 'react'
import { activities, type Activity } from '@/contracts/activities'
import { type Editing, useEditing } from '@/features/activity/edit/useEditing'
import type { ApiError } from '@/page/api/ApiError'
import { useAnswer } from '@/page/api/useAnswer'
import { openThings } from '@/page/gestures/pages/openThings'
import { type Profile, profileOf } from '@/rules/activity/profile'
import { useCorrections } from './useCorrections'
import { type SavedWay, useParts } from './useParts'

interface Saved {
  item: Activity | null
  way: SavedWay | null
  profile: Profile | null
  editing: Editing
  error: ApiError | null
  reload: () => void
}

// An activity that is over, with its way as the person left it.
export function useSavedWay(id: string): Saved {
  const { data, error, reload } = useAnswer(activities.get, { params: { id } })
  const item = data?.item ?? null
  const corrections = useCorrections(id, item)
  const way = useParts(item, corrections.all)
  const editing = useEditing(way, corrections)
  const { isOpen, close } = editing
  // Back is done with it, and then leaves the page
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `close` changes nothing else
  useEffect(() => (isOpen ? openThings.add(close) : undefined), [isOpen])
  return {
    item,
    way,
    profile: useMemo(() => way && profileOf(way.track), [way]),
    editing,
    error,
    reload: () => void reload(),
  }
}
