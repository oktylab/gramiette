import { type ReactNode, Suspense } from 'react'
import { AppProvider } from '@/components/shell/AppProvider'
import { DocTitle } from '@/components/shell/DocTitle'
import { ConfirmHost, Toaster } from '@/components/ui'

export default function OnboardLayout({ children }: { children: ReactNode }): ReactNode {
  return (
    <AppProvider>
      <Suspense>
        <main className="su-app">{children}</main>
        <Toaster />
        <ConfirmHost />
        <DocTitle />
      </Suspense>
    </AppProvider>
  )
}
