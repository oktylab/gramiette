'use client'
import type { ReactElement, ReactNode } from 'react'
import { ApiError } from '@/page/api/ApiError'
import { ErrorGuard } from './ErrorGuard'

export function NoError({ children }: { children: ReactNode }): ReactElement {
  return (
    <ErrorGuard
      instead={(error) => {
        if (error instanceof ApiError) return null
        throw error
      }}
    >
      {children}
    </ErrorGuard>
  )
}
