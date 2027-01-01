import type { ReactElement, ReactNode } from 'react'
import { ActivityMapAhead } from '@/frontend/features/activity/components/map/ActivityMapAhead'
import { AddSheet } from '@/frontend/features/add/components/find/AddSheet'
import { ShellTabBar } from '@/frontend/features/shell/components/bar/ShellTabBar'
import { ShellOnboardGate } from '@/frontend/features/shell/components/boot/ShellOnboardGate'
import { ShellFrame } from '@/frontend/features/shell/components/boot/ShellFrame'
import { ShellPhoneJobs } from '@/frontend/features/shell/components/jobs/ShellPhoneJobs'
import { ShellLog } from '@/frontend/features/shell/components/log/ShellLog'
import { ShellPageStack } from '@/frontend/features/shell/components/pages/ShellPageStack'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default function AppLayout({ children }: { children: ReactNode }): ReactElement {
  return (
    <ShellFrame>
      <ShellOnboardGate>
        <ShellPageStack>{children}</ShellPageStack>
        <AddSheet />
        <ShellTabBar />
        <ShellLog />
        <ShellPhoneJobs />
        <ActivityMapAhead />
      </ShellOnboardGate>
    </ShellFrame>
  )
}
