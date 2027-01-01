import { usePathname, useSearchParams } from 'next/navigation'
import { type ReactElement, type ReactNode, startTransition, useEffect, useRef, useState } from 'react'
import { GESTURE_PAGES } from '@/frontend/config/gestures/gesturePages'
import { type AppAddress, AppAddressContext } from '@/frontend/hooks/app/useAppPath'
import { navigationPageHistory } from '@/frontend/services/navigation/NavigationPageHistory'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellAddressProviderProps {
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellAddressProvider({ children }: ShellAddressProviderProps): ReactElement {
  const path = usePathname()
  const query = useSearchParams().toString()
  const [address, setAddress] = useState<AppAddress>({ path, query, behind: [] })
  const shown = useRef(address)
  useEffect(() => {
    navigationPageHistory.follow(window)
    const follow = (): void => {
      const { pathname, search } = window.location
      const behind = navigationPageHistory.behind(GESTURE_PAGES.kept)
      const next = { path: pathname, query: search.slice(1), behind }
      const before = shown.current
      if (next.path === before.path && next.query === before.query) return
      shown.current = next
      const isOther = next.path !== before.path || navigationPageHistory.last.kind === 'push'
      if (isOther) setAddress(next)
      else startTransition(() => setAddress(next))
    }
    follow()
    return navigationPageHistory.changes.subscribe(follow)
  }, [])
  return <AppAddressContext value={address}>{children}</AppAddressContext>
}
