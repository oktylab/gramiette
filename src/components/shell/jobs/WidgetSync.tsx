import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { writes } from '@/page/api/request'
import { AfterPause } from '@/page/app/AfterPause'
import { useApp } from '@/page/app/useApp'
import { openedFor, syncWidget, widgetAvailable } from '@/page/native/widget'
import { PAUSE_MS } from './WidgetSync.const'

// Keeps the widget of the home screen in step with the diary, and opens the page one of its buttons asks for.
export function WidgetSync(): null {
  const { user, t, fmt } = useApp()
  const router = useRouter()

  useEffect(() => {
    if (!widgetAvailable()) return
    const open = async (): Promise<void> => {
      const path = await openedFor()
      if (path) router.push(path)
    }
    window.__appOpened = () => void open()
    void open()
  }, [router])

  useEffect(() => {
    if (!widgetAvailable()) return
    const sync = new AfterPause(() => void syncWidget(user, t, fmt), PAUSE_MS)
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
