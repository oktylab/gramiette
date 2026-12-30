'use client'
import { usePathname, useSearchParams } from 'next/navigation'
import { type ReactElement, type ReactNode, startTransition, useEffect, useRef, useState } from 'react'
import { type Address, AddressContext } from '@/page/address/usePath'
import { pageHistory } from '@/page/gestures/pages/PageHistory'

export function AddressProvider({ children }: { children: ReactNode }): ReactElement {
  const path = usePathname()
  const query = useSearchParams().toString()
  const [address, setAddress] = useState<Address>({ path, query })
  const shown = useRef(address)
  useEffect(() => {
    pageHistory.follow(window)
    const follow = (): void => {
      const next = { path: window.location.pathname, query: window.location.search.slice(1) }
      const before = shown.current
      if (next.path === before.path && next.query === before.query) return
      shown.current = next
      const isOther = next.path !== before.path || pageHistory.last.kind === 'push'
      if (isOther) setAddress(next)
      else startTransition(() => setAddress(next))
    }
    follow()
    return pageHistory.changes.subscribe(follow)
  }, [])
  return <AddressContext value={address}>{children}</AddressContext>
}
