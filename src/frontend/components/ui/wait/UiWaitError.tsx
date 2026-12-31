import { QueryErrorResetBoundary } from '@tanstack/react-query'
import type { ReactElement, ReactNode } from 'react'
import { ApiError } from '@/frontend/services/api/ApiError'
import { UiErrorGuard } from './UiErrorGuard'
import { UiFailed } from './UiFailed'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiWaitErrorProps {
  isQuiet?: boolean
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiWaitError({ isQuiet = false, children }: UiWaitErrorProps): ReactElement {
  return (
    <QueryErrorResetBoundary>
      {({ reset: askAgain }) => (
        <UiErrorGuard
          instead={(error, reset) => {
            if (!(error instanceof ApiError)) throw error
            if (isQuiet) return null
            const retry = (): void => {
              askAgain()
              reset()
            }
            return <UiFailed error={error} onRetry={retry} />
          }}
        >
          {children}
        </UiErrorGuard>
      )}
    </QueryErrorResetBoundary>
  )
}
