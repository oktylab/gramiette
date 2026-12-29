import { type ReactElement, type ReactNode, Suspense } from 'react'
import { AppProvider } from '@/components/shell/boot/AppProvider'
import { DocTitle } from '@/components/shell/DocTitle'
import { ConfirmHost, Toaster } from '@/components/ui'

export default function OnboardLayout({ children }: { children: ReactNode }): ReactElement {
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
