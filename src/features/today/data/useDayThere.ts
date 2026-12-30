import { useState } from 'react'
import { activities } from '@/contracts/activities'
import { diary } from '@/contracts/diary'
import { targets } from '@/contracts/targets'
// eslint-disable-next-line no-restricted-imports -- the whole day changes at once, not card by card
import { useIsComing } from '@/page/api/cache/useIsComing'
import { doneOn } from './doneOn'

// The day whose cards can be drawn whole: the one before stays until everything of the new one has come, and then all of
// it changes at once.
export function useDayThere(date: string): string {
  const [there, setThere] = useState(date)
  const day = useIsComing(diary.day, { params: { date } })
  const goals = useIsComing(targets.get, { query: { date } })
  const done = useIsComing(activities.list, doneOn(date))
  const isComing = day || goals || done
  if (!isComing && there !== date) setThere(date)
  return isComing ? there : date
}
