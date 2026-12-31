'use client'

import { QueryClientProvider } from '@tanstack/react-query'
import { type ReactElement, type ReactNode, Suspense } from 'react'
import { UiSumKeys, UiToastCard, UiConfirmSheet } from '@/frontend/components/ui'
import { ShellDocTitle } from '@/frontend/features/shell/components/bar/ShellDocTitle'
import { ShellAddressProvider } from './ShellAddressProvider'
import { ShellAppProvider } from './ShellAppProvider'
import { queryClient } from '@/frontend/queries/queryClient'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellFrameProps {
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellFrame({ children }: ShellFrameProps): ReactElement {
  return (
    <QueryClientProvider client={queryClient}>
      <ShellAppProvider>
        <Suspense>
          <ShellAddressProvider>
            {children}
            <UiSumKeys />
            <UiToastCard />
            <UiConfirmSheet />
            <ShellDocTitle />
          </ShellAddressProvider>
        </Suspense>
      </ShellAppProvider>
    </QueryClientProvider>
  )
}
