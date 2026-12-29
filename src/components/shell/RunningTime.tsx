import type { ReactElement } from 'react'
import { activities } from '@/contracts/activities'
import { useAnswer } from '@/page/api/useAnswer'
import { RunningClock } from './RunningClock'

// Under the picture of its tab: the time of the activity that goes on, else the name of the tab.
export function RunningTime({ name }: { name: string }): ReactElement {
  const { data } = useAnswer(activities.going, {})
  return data?.item ? <RunningClock item={data.item} name={name} /> : <span>{name}</span>
}
