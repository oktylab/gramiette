import { type ReactElement, useState } from 'react'
import { ActivityBackButton } from './ActivityBackButton'
import { ActivitySavedCard } from './ActivitySavedCard'
import { ActivitySavedPicture } from './ActivitySavedPicture'
import { ActivityGoingCard } from '@/frontend/features/activity/components/card/ActivityGoingCard'
import { ActivityGoingFoot } from '@/frontend/features/activity/components/card/ActivityGoingFoot'
import { ActivityPanelLayout } from '@/frontend/features/activity/components/card/ActivityPanelLayout'
import { ActivityEditHead } from '@/frontend/features/activity/components/edit/ActivityEditHead'
import { ActivityEditPanel } from '@/frontend/features/activity/components/edit/ActivityEditPanel'
import { useActivityReplay } from '@/frontend/features/activity/hooks/saved/useActivityReplay'
import { useActivitySavedWay } from '@/frontend/features/activity/hooks/saved/useActivitySavedWay'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivitySavedViewProps {
  id: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivitySavedView({ id }: ActivitySavedViewProps): ReactElement | null {
  const { item, way, editing } = useActivitySavedWay(id)
  const { replay, start, close: stopReplay } = useActivityReplay(item)
  const [isUp, setIsUp] = useState(false)
  const [at, setAt] = useState<number | null>(null)

  if (!way) return null
  const { isOpen, open, close } = editing
  const isWhole = !isOpen && !replay
  const pull = (up: boolean): void => {
    setIsUp(up)
    setAt(null)
  }
  const size = replay ? 'going' : 'saved'

  return (
    <ActivityPanelLayout
      size={isOpen ? 'editing' : size}
      isUp={isUp && isWhole}
      onUp={isWhole ? pull : undefined}
      picture={(covered) => <ActivitySavedPicture {...{ covered, way, editing, replay, at }} onClose={stopReplay} />}
      over={isOpen ? <ActivityEditHead item={item} onDone={close} /> : <ActivityBackButton />}
      foot={replay && <ActivityGoingFoot going={replay} />}
    >
      {isOpen && <ActivityEditPanel way={way} editing={editing} />}
      {replay && <ActivityGoingCard going={replay} />}
      {isWhole && <ActivitySavedCard {...{ item, way, at }} onAt={setAt} onReplay={start} onEdit={open} />}
    </ActivityPanelLayout>
  )
}
