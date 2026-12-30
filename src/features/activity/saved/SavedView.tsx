'use client'
import { type ReactElement, useState } from 'react'
import { GoingCard } from '@/features/activity/card/GoingCard'
import { GoingFoot } from '@/features/activity/card/GoingFoot'
import { EditOver } from '@/features/activity/edit/EditOver'
import { EditPanel } from '@/features/activity/edit/EditPanel'
import { PanelLayout } from '@/features/activity/panel/PanelLayout'
import { RoutePicture } from '@/features/activity/picture/RoutePicture'
import type { PictureOf } from '@/features/activity/picture/useMapView'
import { ReplayBar } from '@/features/activity/replay/ReplayBar'
import { type Replay, useReplay } from '@/features/activity/replay/useReplay'
import type { Editing } from '@/features/activity/tiles/tileChanges'
import { type SavedWay, useSavedWay } from '@/features/activity/way/useSavedWay'
import { placesOf } from '@/rules/activity/line/line'
import { BackOver } from './BackOver'
import { SavedCard } from './SavedCard'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SavedView({ id }: { id: string }): ReactElement | null {
  const { item, way, profile, editing } = useSavedWay(id)
  const { replay, start, close: stopReplay } = useReplay(item)
  const [isUp, setUp] = useState(false)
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
    <PanelLayout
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
    </PanelLayout>
  )
}

interface Seen {
  way: SavedWay
  editing: Editing
  replay: Replay | null
  at: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function pictureOf({ way, editing, replay, at }: Seen): Omit<PictureOf, 'room'> {
  if (replay) return { way: replay.way, unsure: replay.unsure, again: replay.again, isLive: true }
  const whole = { way, began: way.recordedAt }
  if (!editing.isOpen) return { ...whole, at: at === null ? null : (placesOf(way.track)[at] ?? null) }
  const { edge, marked, focus, bendable, touch } = editing
  return { ...whole, at: edge, marked, focus, bendable, touch }
}
