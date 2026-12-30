'use client'
import { createElement, type ReactElement, type ReactNode, Suspense } from 'react'
import { Gap } from './Gap'
import { NoError } from './NoError'
import { useRetry } from './useRetry'

interface LaterProps {
  /** what is known of it at once: looks the same, and can do nothing yet */
  instead?: ReactNode
  children: ReactNode
}

// Around a small thing that may come a moment later and moves nothing by it: the value of a row, what stands at the end of
// a title. Without its answer it simply stays away, or as it was the last time.
export function Later({ instead, children }: LaterProps): ReactElement {
  const onWait = useRetry()
  const small = (
    <NoError>
      <Suspense fallback={<Gap onWait={onWait}>{instead}</Gap>}>{children}</Suspense>
    </NoError>
  )
  // where the app is drawn without a browser it says that this may come later
  return typeof window === 'undefined' ? createElement('wait-later', null, small) : small
}
