'use client'
import type { ReactElement, ReactNode } from 'react'
import { ApiError } from '@/page/api/ApiError'
import { answers } from '@/page/api/cache/AnswerCache'
import { ErrorGuard } from './ErrorGuard'
import { Failed } from './Failed'

export function WaitError({ children }: { children: ReactNode }): ReactElement {
  return (
    <ErrorGuard
      instead={(error, reset) => {
        if (!(error instanceof ApiError)) throw error
        const retry = (): void => {
          answers.forgetFailed()
          reset()
        }
        return <Failed error={error} onRetry={retry} />
      }}
    >
      {children}
    </ErrorGuard>
  )
}
