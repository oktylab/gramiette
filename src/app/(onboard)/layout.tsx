import { type ReactElement, type ReactNode, Suspense } from 'react'
import { AddressProvider } from '@/components/shell/boot/AddressProvider'
import { AppProvider } from '@/components/shell/boot/AppProvider'
import { DocTitle } from '@/components/shell/DocTitle'
import { ConfirmHost, Toaster } from '@/components/ui'

export default function OnboardLayout({ children }: { children: ReactNode }): ReactElement {
  return (
    <AppProvider>
      <Suspense>
        <AddressProvider>
          <main className="su-app">{children}</main>
          <Toaster />
          <ConfirmHost />
          <DocTitle />
        </AddressProvider>
      </Suspense>
    </AppProvider>
  )
}
