import { toasts } from '@/page/app/toasts'
import { leaveCopy } from './leaveCopy'

const LEAVING_MS = 160

export function onToastChange(listener: () => void): () => void {
  return toasts.subscribe(() => {
    const last = document.querySelector<HTMLElement>('.toast:not(.closing, [data-thrown])')
    if (last && !toasts.now()) leaveCopy(last, LEAVING_MS)
    listener()
  })
}
