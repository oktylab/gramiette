'use client'
import { type ReactElement, useEffect, useSyncExternalStore } from 'react'
import { usePath } from '@/page/address/usePath'
import { toasts } from '@/page/app/toasts'
import { openThings } from '@/page/gestures/pages/openThings'
import { leaveCopy } from './leaveCopy'
import { ToastCard } from './ToastCard'

const LEAVING_MS = 160

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function Toaster(): ReactElement | null {
  const toast = useSyncExternalStore(onToastChange, toasts.now, toasts.now)
  const path = usePath()
  useEffect(() => toasts.leaveBehind(), [path])
  useEffect(() => openThings.opened.subscribe(() => toasts.leaveBehind()), [])
  return toast && <ToastCard key={toast.id} toast={toast} />
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function onToastChange(listener: () => void): () => void {
  return toasts.subscribe(() => {
    const last = document.querySelector<HTMLElement>('.toast:not(.closing, [data-thrown])')
    if (last && !toasts.now()) leaveCopy(last, LEAVING_MS)
    listener()
  })
}
