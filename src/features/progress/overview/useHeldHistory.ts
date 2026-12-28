import { useState } from 'react'
import type { History } from '@/contracts/history'
import { useHistory } from '@/features/progress/useHistory'

// The last answer stays on screen while the next one is worked out.
export function useHeldHistory(days: number): History | undefined {
  const { data } = useHistory(days)
  const [last, setLast] = useState(data)
  if (data && data !== last) setLast(data)
  return data ?? last
}
