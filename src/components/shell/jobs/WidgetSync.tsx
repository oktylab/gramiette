import { useEffect } from 'react'
import { openPage } from '@/page/address/openPage'
import { writes } from '@/page/api/request'
import { AfterPause } from '@/page/app/AfterPause'
import { useApp } from '@/page/app/useApp'
import { openedFor, syncWidget, widgetAvailable } from '@/page/native/widget'

const WIDGET_PAUSE_MS = 800

export function WidgetSync(): null {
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
    const sync = new AfterPause(() => void syncWidget(user, t, fmt), WIDGET_PAUSE_MS)
    sync.soon()
    const offWrites = writes.subscribe(sync.soon)
    document.addEventListener('visibilitychange', sync.soon)
    return () => {
      sync.stop()
      offWrites()
      document.removeEventListener('visibilitychange', sync.soon)
    }
  }, [user, t, fmt])
  return null
}
