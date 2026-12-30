import { useState, useSyncExternalStore } from 'react'
import { answers } from '@/page/api/cache/answers'

// For what waits: answers how to say that it does. From then on it looks again at every answer that comes. React alone
// would do so only a third of a second after a shape was shown.
export function useRetry(): (isWaiting: boolean) => void {
  const [isWaiting, setWaiting] = useState(false)
  useSyncExternalStore(
    answers.subscribe,
    () => (isWaiting ? answers.came() : 0),
    () => 0,
  )
  return setWaiting
}
