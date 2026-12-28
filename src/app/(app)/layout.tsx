import { type ReactNode, Suspense } from 'react'
import { AppProvider } from '@/components/shell/AppProvider'
import { DocTitle } from '@/components/shell/DocTitle'
import { OnboardGate } from '@/components/shell/OnboardGate'
import { PhoneJobs } from '@/components/shell/PhoneJobs'
import { TabBar } from '@/components/shell/TabBar'
import { ConfirmHost, SumKeys, Toaster } from '@/components/ui'
import { Screens } from './Screens'

export default function AppLayout({ children }: { children: ReactNode }): ReactNode {
  return (
    <AppProvider>
      <Suspense>
        <OnboardGate>
          <Screens>{children}</Screens>
          <TabBar />
          <PhoneJobs />
        </OnboardGate>
        <SumKeys />
        <Toaster />
        <ConfirmHost />
        <DocTitle />
      </Suspense>
    </AppProvider>
  )
}
