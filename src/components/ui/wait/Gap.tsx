import { type ReactElement, type ReactNode, useLayoutEffect } from 'react'

interface GapProps {
  onWait: (isWaiting: boolean) => void
  children?: ReactNode
}

export function Gap({ onWait, children }: GapProps): ReactElement {
  useLayoutEffect(() => {
    onWait(true)
    return () => onWait(false)
  }, [onWait])
  return <>{children}</>
}
