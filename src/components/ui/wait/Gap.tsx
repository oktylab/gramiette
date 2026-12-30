import { type ReactElement, type ReactNode, useLayoutEffect } from 'react'

interface GapProps {
  onWait: (isWaiting: boolean) => void
  children?: ReactNode
}

// Nothing yet, where the room is kept by what stands around it.
export function Gap({ onWait, children }: GapProps): ReactElement {
  useLayoutEffect(() => {
    onWait(true)
    return () => onWait(false)
  }, [onWait])
  return <>{children}</>
}
