import { type ReactElement, useEffect, useSyncExternalStore } from 'react'
import { useAppPath } from '@/frontend/hooks/app/useAppPath'
import { navigationLayers } from '@/frontend/services/navigation/NavigationLayers'
import { noticeFollowToast } from '@/frontend/services/notices/noticeFollowToast'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { UiToast } from './UiToast'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiToastCardProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiToastCard(_props: UiToastCardProps): ReactElement | null {
  const toast = useSyncExternalStore(noticeFollowToast, noticeToasts.now, noticeToasts.now)
  const path = useAppPath()
  useEffect(() => noticeToasts.leaveBehind(), [path])
  useEffect(() => navigationLayers.opened.subscribe(() => noticeToasts.leaveBehind()), [])
  return toast && <UiToast key={toast.id} toast={toast} />
}
