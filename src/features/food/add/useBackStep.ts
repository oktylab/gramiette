import { useEffect, useRef } from 'react'
import { openThings } from '@/page/gestures/pages/openThings'

// The phone's Back takes this step first, while there is one to take, and leaves the page after that.
export function useBackStep(isInside: boolean, step: () => void): void {
  const latest = useRef(step)
  useEffect(() => {
    latest.current = step
  })
  useEffect(() => (isInside ? openThings.add(() => latest.current()) : undefined), [isInside])
}
