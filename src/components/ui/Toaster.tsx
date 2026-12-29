'use client'
import { usePathname } from 'next/navigation'
import { type ReactElement, useEffect, useSyncExternalStore } from 'react'
import { toasts } from '@/page/app/toasts'
import { openThings } from '@/page/gestures/openThings'
import { leaveCopy } from './leaveCopy'
import { ToastCard } from './ToastCard'

const LEAVING_MS = 160

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Deleting something never asks first when it can be undone: it goes, and the toast offers Undo.
export function Toaster(): ReactElement | null {
  const toast = useSyncExternalStore(subscribe, toasts.now, toasts.now)
  const path = usePathname()
  useEffect(() => toasts.leaveBehind(), [path])
  useEffect(() => openThings.opened.subscribe(() => toasts.leaveBehind()), [])
  return toast && <ToastCard key={toast.id} toast={toast} />
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function subscribe(listener: () => void): () => void {
  return toasts.subscribe(() => {
    const last = document.querySelector<HTMLElement>('.toast:not(.closing, [data-thrown])')
    if (last && !toasts.now()) leaveCopy(last, LEAVING_MS)
    listener()
  })
}
