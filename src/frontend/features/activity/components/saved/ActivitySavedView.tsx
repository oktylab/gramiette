import { type ReactElement, useState } from 'react'
import { ActivityBackButton } from './ActivityBackButton'
import { ActivitySavedCard } from './ActivitySavedCard'
import { ActivitySavedPicture } from './ActivitySavedPicture'
import { ActivityPanelLayout } from '@/frontend/features/activity/components/card/ActivityPanelLayout'
import { ActivityEditHead } from '@/frontend/features/activity/components/edit/ActivityEditHead'
import { ActivityEditPanel } from '@/frontend/features/activity/components/edit/ActivityEditPanel'
import { useActivitySensors } from '@/frontend/features/activity/hooks/sensors/useActivitySensors'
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
  const sensors = useActivitySensors()
  const [isUp, setIsUp] = useState(false)

  const { isOpen, open, close } = editing
  const canPull = !isOpen && !sensors.isOpen
  const size = sensors.isOpen ? 'going' : 'saved'

  return (
    <ActivityPanelLayout
      size={isOpen ? 'editing' : size}
      isUp={isUp && canPull}
      onUp={canPull ? setIsUp : undefined}
      picture={(covered) => <ActivitySavedPicture {...{ covered, way, editing }} seen={sensors.seen} />}
      over={isOpen ? <ActivityEditHead item={item} onDone={close} /> : <ActivityBackButton />}
    >
      {isOpen && way && <ActivityEditPanel way={way} editing={editing} />}
      {!isOpen && <ActivitySavedCard {...{ item, way, sensors }} onEdit={open} />}
    </ActivityPanelLayout>
  )
}
