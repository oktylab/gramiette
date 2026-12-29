import { useEffect, useRef } from 'react'
import { activities } from '@/contracts/activities'
import { ask, invalidate } from '@/page/api/ask'
import { type Recorded, recorder } from '@/page/recording/Recorder'
import { lostClock } from '@/rules/activity/lostClock'
import type { Going } from '@/features/activity/live/useGoing'

// The notice of the phone can pause too, and the phone can end the app. What the recorder says then counts.
export function useRecorderClock({ item }: Going, { id: recordedId, clock }: Recorded): void {
  const { id, seconds, goingSince, startedAt } = item
  const isBusy = useRef(false)
  const isKnown = recordedId === id
  const isApart = isKnown && !!goingSince !== !!clock?.goingSince

  useEffect(() => {
    if (!isApart || isBusy.current) return
    isBusy.current = true
    const settle = async (): Promise<void> => {
      // a tap on the screen reaches the recorder a moment later
      const { clock: known, fixes } = await recorder.settled(id)
      if (!!goingSince === !!known?.goingSince) return
      // without the permission only the time is counted, and nobody else has a clock
      if (!known && (await recorder.places.allowed()) !== 'yes') return
      const right = known ?? lostClock({ seconds, goingSince, startedAt }, fixes.t.at(-1))
      const body = { seconds: Math.round(right.seconds), goingSince: right.goingSince }
      await ask(activities.change, { params: { id }, body })
      invalidate(activities)
    }
    void settle().finally(() => {
      isBusy.current = false
    })
  }, [isApart, clock, id, seconds, goingSince, startedAt])
}
