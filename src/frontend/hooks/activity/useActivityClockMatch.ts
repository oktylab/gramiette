import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { activityMutations } from '@/frontend/queries/activityMutations'
import { activityQueries } from '@/frontend/queries/activityQueries'
import { type RecorderRecorded, recorder } from '@/frontend/services/recorder/Recorder'
import { lostClock } from '@/frontend/utils/activity/activityClock'
import type { GoingActivity } from '@/shared/schemas/activity/activities'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityClockMatch(
  { id, startedAt, goingSince }: GoingActivity,
  { id: recordedId, clock }: RecorderRecorded,
): void {
  const client = useQueryClient()
  const { mutateAsync: putRight } = useMutation(activityMutations.clock(id))
  const isBusy = useRef(false)
  const isKnown = recordedId === id
  const isApart = isKnown && !!goingSince !== !!clock?.goingSince

  useEffect(() => {
    if (!isApart || isBusy.current) return
    isBusy.current = true
    const settle = async (): Promise<void> => {
      const { clock: known, fixes } = await recorder.settled({ id, startedAt })
      const item = client.getQueryData(activityQueries.going().queryKey)?.item
      if (item?.id !== id || !!item.goingSince === !!known?.goingSince) return
      if (!known && (await recorder.places.allowed('place')) !== 'yes') return
      const right = known ?? lostClock(item, fixes.t.at(-1))
      await putRight({ seconds: Math.round(right.seconds), goingSince: right.goingSince }).catch(() => undefined)
    }
    void settle().finally(() => {
      isBusy.current = false
    })
  }, [isApart, clock, id, startedAt, goingSince, client, putRight])
}
