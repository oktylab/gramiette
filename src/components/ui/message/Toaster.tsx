'use client'
import { usePathname } from 'next/navigation'
import { type ReactElement, useEffect, useSyncExternalStore } from 'react'
import { toasts } from '@/page/app/toasts'
import { openThings } from '@/page/gestures/pages/openThings'
import { ToastCard } from './ToastCard'
import { onToastChange } from './onToastChange'

// Deleting something never asks first when it can be undone: it goes, and the toast offers Undo.
export function Toaster(): ReactElement | null {
  const toast = useSyncExternalStore(onToastChange, toasts.now, toasts.now)
  const path = usePathname()
  useEffect(() => toasts.leaveBehind(), [path])
  useEffect(() => openThings.opened.subscribe(() => toasts.leaveBehind()), [])
  return toast && <ToastCard key={toast.id} toast={toast} />
}
