import { useEffect } from 'react'
import { openPage } from '@/frontend/services/navigation/navigationOpenPage'
import { apiEngine } from '@/frontend/services/api/ApiEngine'
import { EventAfterPause } from '@/frontend/services/events/EventAfterPause'
import { useApp } from '@/frontend/hooks/app/useApp'
import { openedFor, syncWidget, widgetAvailable } from '@/frontend/features/shell/services/shellWidget'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellWidgetSyncProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellWidgetSync(_props: ShellWidgetSyncProps): null {
  const { user, t, fmt } = useApp()

  useEffect(() => {
    if (!widgetAvailable()) return
    const open = async (): Promise<void> => {
      const path = await openedFor()
      if (path) openPage(path)
    }
    window.__appOpened = () => void open()
    void open()
  }, [])

  useEffect(() => {
    if (!widgetAvailable()) return
    const sync = new EventAfterPause(() => void syncWidget(user, t, fmt), 800)
    sync.soon()
    const offWrites = apiEngine.writes.subscribe(sync.soon)
    document.addEventListener('visibilitychange', sync.soon)
    return () => {
      sync.stop()
      offWrites()
      document.removeEventListener('visibilitychange', sync.soon)
    }
  }, [user, t, fmt])
  return null
}
