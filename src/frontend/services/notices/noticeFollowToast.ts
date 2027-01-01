import { uiLeaveCopy } from '@/frontend/services/ui/uiLeaveCopy'
import { noticeToasts } from './NoticeToasts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function noticeFollowToast(listener: () => void): () => void {
  return noticeToasts.subscribe(() => {
    const last = document.querySelector<HTMLElement>('[data-toast]:not([data-closing], [data-thrown])')
    if (last && !noticeToasts.now()) uiLeaveCopy(last, 160)
    listener()
  })
}
