import { createContext, useState, useSyncExternalStore } from 'react'
import { answers } from '@/page/api/cache/AnswerCache'

export const InWait = createContext(false)

export function useRetry(): (isWaiting: boolean) => void {
  const [isWaiting, setWaiting] = useState(false)
  useSyncExternalStore(
    answers.subscribe,
    () => (isWaiting ? answers.came() : 0),
    () => 0,
  )
  return setWaiting
}
