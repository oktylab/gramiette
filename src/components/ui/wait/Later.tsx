'use client'
import { createElement, type ReactElement, type ReactNode, Suspense } from 'react'
import { Gap } from './Gap'
import { NoError } from './NoError'
import { useRetry } from './useRetry'

interface LaterProps {
  instead?: ReactNode
  children: ReactNode
}

export function Later({ instead, children }: LaterProps): ReactElement {
  const onWait = useRetry()
  const small = (
    <NoError>
      <Suspense fallback={<Gap onWait={onWait}>{instead}</Gap>}>{children}</Suspense>
    </NoError>
  )
  return typeof window === 'undefined' ? createElement('wait-later', null, small) : small
}
