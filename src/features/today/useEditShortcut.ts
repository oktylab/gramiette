import { useSearchParams } from 'next/navigation'
import { useEffect } from 'react'
import { setAddress } from '@/page/gestures/pages/address'
import type { Open } from './opened'

// The search in the settings leads here: /?edit=cards.
export function useEditShortcut(open: Open): void {
  const isAsked = useSearchParams().has('edit')

  useEffect(() => {
    if (!isAsked) return
    setAddress('/')
    queueMicrotask(() => open({ is: 'edit' }))
  }, [isAsked, open])
}
