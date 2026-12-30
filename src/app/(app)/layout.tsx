import { type ReactElement, type ReactNode, Suspense } from 'react'
import { AddressProvider } from '@/components/shell/boot/AddressProvider'
import { AppProvider } from '@/components/shell/boot/AppProvider'
import { DocTitle } from '@/components/shell/DocTitle'
import { OnboardGate } from '@/components/shell/boot/OnboardGate'
import { PhoneJobs } from '@/components/shell/jobs/PhoneJobs'
import { TabBar } from '@/components/shell/TabBar'
import { AddSheet } from '@/features/food'
import { ConfirmHost, SumKeys, Toaster } from '@/components/ui'
import { Screens } from './Screens'

export default function AppLayout({ children }: { children: ReactNode }): ReactElement {
  return (
    <AppProvider>
      <Suspense>
        <AddressProvider>
          <OnboardGate>
            <Screens>{children}</Screens>
            <AddSheet />
            <TabBar />
            <PhoneJobs />
          </OnboardGate>
          <SumKeys />
          <Toaster />
          <ConfirmHost />
          <DocTitle />
        </AddressProvider>
      </Suspense>
    </AppProvider>
  )
}
