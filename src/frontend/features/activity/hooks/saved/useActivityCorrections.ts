import { useMutation } from '@tanstack/react-query'
import { useMemo } from 'react'
import type { ActivityCorrections } from '@/frontend/features/activity/schemas/activitySavedWay'
import { activityMutations } from '@/frontend/queries/activityMutations'
import { shifted } from '@/shared/calculations/activity/way/withRoom'
import { ADDED } from '@/shared/config/activity/activity'
import type { Activity } from '@/shared/schemas/activity/activities'
import type { Correction } from '@/shared/schemas/activity/activityTrack'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityCorrections({ id, corrections: saved }: Activity): ActivityCorrections {
  const { mutate } = useMutation(activityMutations.correct(id))
  const all = useMemo(() => shifted(saved, ADDED.places), [saved])
  const save = (corrections: Correction[]): void => mutate({ corrections })

  return {
    all,
    add: (correction) => save([...saved, ...shifted([correction], -ADDED.places)]),
    undo: () => save(saved.slice(0, -1)),
  }
}
