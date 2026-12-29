import { useState } from 'react'
import { activities } from '@/contracts/activities'
import { diary } from '@/contracts/diary'
import { targets } from '@/contracts/targets'
import { addDays } from '@/domain/days'
import { useAnswer } from '@/page/api/useAnswer'

const doneOn = (date: string): { query: { from: string; to: string } } => ({ query: { from: date, to: date } })

// The day whose cards can be drawn whole: the one before stays until everything of the new one has come, and then all of
// it changes at once.
export function useDayThere(date: string): string {
  const [there, setThere] = useState(date)
  const day = useAnswer(diary.day, { params: { date } })
  const goals = useAnswer(targets.get, { query: { date } })
  const done = useAnswer(activities.list, doneOn(date))
  // asked for ahead, as the food of these two is by the card that is swiped
  useAnswer(activities.list, doneOn(addDays(date, -1)))
  useAnswer(activities.list, doneOn(addDays(date, 1)))
  const isComing = day.loading || goals.loading || done.loading
  if (!isComing && there !== date) setThere(date)
  return isComing ? there : date
}
