import type { ReactElement, ReactNode } from 'react'
import { SkeletonTheme } from 'react-loading-skeleton'
import { UI_PAGE_LOOKS } from '@/frontend/config/ui/uiPageLooks'
import { SHELL_SKELETON } from '@/frontend/features/shell/config/shellSkeleton'
import { ShellReminderSync } from '@/frontend/features/shell/components/jobs/ShellReminderSync'
import { ShellWidgetSync } from '@/frontend/features/shell/components/jobs/ShellWidgetSync'
import { useShellApp } from '@/frontend/features/shell/hooks/useShellApp'
import { AppContext } from '@/frontend/hooks/app/useApp'
import { apiEngine } from '@/frontend/services/api/ApiEngine'
import { ShellEngineBoot } from './ShellEngineBoot'
import { ShellStartFailed } from './ShellStartFailed'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
if (typeof window !== 'undefined') apiEngine.start()

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellAppProviderProps {
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellAppProvider({ children }: ShellAppProviderProps): ReactElement {
  const { app, failed } = useShellApp()
  if (app) {
    return (
      <AppContext value={app}>
        <ShellReminderSync />
        <ShellWidgetSync />
        <SkeletonTheme {...SHELL_SKELETON}>{children}</SkeletonTheme>
      </AppContext>
    )
  }
  if (failed) return <ShellStartFailed error={failed} />
  return (
    <div data-boot-wait aria-busy className={UI_PAGE_LOOKS.alone}>
      <ShellEngineBoot />
    </div>
  )
}
