'use client'
import { type ReactElement, useState } from 'react'
import { EditOver } from '@/features/activity/edit/EditOver'
import { EditPanel } from '@/features/activity/edit/EditPanel'
import { GoingCard } from '@/features/activity/going/GoingCard'
import { GoingFoot } from '@/features/activity/going/GoingFoot'
import { RoutePicture } from '@/features/activity/map/RoutePicture'
import { Layout } from '@/features/activity/panel/Layout'
import { useSavedWay } from '@/features/activity/parts/useSavedWay'
import { ReplayBar } from '@/features/activity/replay/ReplayBar'
import { useReplay } from '@/features/activity/replay/useReplay'
import { BackOver } from './BackOver'
import { pictureOf } from './pictureOf'
import { SavedCard } from './SavedCard'

// One that is over: its way first, the same card under it, and how it went on further down. What changes it stands at the very
// end, and the map is only looked at until somebody asks to edit. While it goes again it looks as it did when it was gone.
export function SavedView({ id }: { id: string }): ReactElement | null {
  const { item, way, profile, editing } = useSavedWay(id)
  const { replay, start, close: stopReplay } = useReplay(item)
  const [isUp, setUp] = useState(false)
  // the place on the way that a finger reads on a graph
  const [at, setAt] = useState<number | null>(null)

  if (!way || !profile) return null
  const { isOpen, open, close } = editing
  const isWhole = !isOpen && !replay
  const pull = (up: boolean): void => {
    setUp(up)
    setAt(null)
  }
  const size = replay ? 'going' : 'saved'

  return (
    <Layout
      size={isOpen ? 'editing' : size}
      isUp={isUp && isWhole}
      onUp={isWhole ? pull : undefined}
      picture={(room) => (
        <RoutePicture
          room={room}
          {...pictureOf({ way, editing, replay, at })}
          onCard={replay && <ReplayBar replay={replay} onClose={stopReplay} />}
        />
      )}
      over={isOpen ? <EditOver item={item} onDone={close} /> : <BackOver />}
      foot={replay && <GoingFoot going={replay} />}
    >
      {isOpen && <EditPanel {...{ way, editing }} />}
      {replay && <GoingCard going={replay} />}
      {isWhole && <SavedCard {...{ item, way, profile, at }} onAt={setAt} onReplay={start} onEdit={open} />}
    </Layout>
  )
}
