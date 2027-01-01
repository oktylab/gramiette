import { type ReactElement, type ReactNode, useEffect, useSyncExternalStore } from 'react'
import { useAppPath } from '@/frontend/hooks/app/useAppPath'
import { navigationLayers } from '@/frontend/services/navigation/NavigationLayers'
import { noticeFollowToast } from '@/frontend/services/notices/noticeFollowToast'
import { type NoticeFood, noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { noticePlace } from '@/frontend/utils/noticePlace'
import { UiToast } from './UiToast'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiToastCardProps {
  foodPicture: (food: NoticeFood, place: string) => ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiToastCard({ foodPicture }: UiToastCardProps): ReactElement | null {
  const toast = useSyncExternalStore(noticeFollowToast, noticeToasts.now, noticeToasts.now)
  const path = useAppPath()
  useEffect(() => noticeToasts.leaveBehind(), [path])
  useEffect(() => navigationLayers.opened.subscribe(() => noticeToasts.leaveBehind()), [])
  if (!toast) return null
  const picture = toast.food && foodPicture(toast.food, noticePlace(toast.id))
  return <UiToast key={toast.id} {...{ toast, picture }} />
}
