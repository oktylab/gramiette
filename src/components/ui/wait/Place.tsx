'use client'
import { type ReactElement, type ReactNode, Suspense, useCallback, useContext, useRef } from 'react'
import { Ghost } from './Ghost'
import { InWait } from './InWait'
import { There } from './There'
import { useRetry } from './useRetry'
import { WaitError } from './WaitError'

interface PlaceProps {
  /** by which its look is remembered; null for one that only shows the logo */
  name: string | null
  isCopy?: boolean
  children: ReactNode
}

// Shows what is in it, or the look of it while that is on the way, or what went wrong.
export function Place({ name, isCopy = false, children }: PlaceProps): ReactElement {
  const isInside = useContext(InWait)
  const seenRef = useRef(false)
  const onWait = useRetry()
  const leave = useCallback((isSeen: boolean) => {
    seenRef.current = isSeen
  }, [])
  return (
    <WaitError>
      <Suspense fallback={<Ghost name={name} isInside={isInside} onWait={onWait} onLeave={leave} />}>
        <InWait value>
          <There name={name} isCopy={isCopy} seenRef={seenRef}>
            {children}
          </There>
        </InWait>
      </Suspense>
    </WaitError>
  )
}
