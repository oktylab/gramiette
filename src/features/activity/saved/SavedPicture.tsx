import type { ReactElement } from 'react'
import type { Activity, ActivityLine } from '@/contracts/activities'
import { RoutePicture } from '@/features/activity/map/RoutePicture'
import { lineOf } from '@/domain/activity'
import type { Stretch } from '@/features/activity/map/wayLines'
import type { Room } from '@/features/activity/panel/Layout'
import { DonePicture } from '@/features/activity/picture/DonePicture'
import { KindMark } from '@/features/activity/picture/KindMark'
import { Stage } from '@/features/activity/picture/Stage'
import type { Kilometre } from '@/rules/activity/kilometres'
import type { Looked } from './useLook'

interface SavedPictureProps {
  room: Room
  item: Activity
  last: ActivityLine | null
  look: Looked
  kms: Kilometre[]
  /** what stays, while it is being cut */
  kept: Stretch | null
}

// The map or the drawing, with what is looked at below standing out.
export function SavedPicture({ room, item, last, look, kms, kept }: SavedPictureProps): ReactElement {
  const { track, detail } = item
  const { at, km, line } = look
  if (detail.way !== 'route')
    return (
      <Stage room={room}>
        <DonePicture item={item} last={last} chosen={line} />
      </Stage>
    )
  const gone = at === null ? null : { from: 0, to: at }
  const chosen = km === null ? gone : (kms[km] ?? null)
  // a way too short for a line is the dot where it was
  const dot = lineOf(track) ? at : 0
  const place = track && dot !== null ? { lat: track.lat[dot] ?? 0, lon: track.lon[dot] ?? 0 } : null
  return (
    <RoutePicture
      room={room}
      track={track}
      at={place}
      marked={kept ?? chosen}
      empty={
        <Stage room={room}>
          <KindMark kind={item.kind} />
        </Stage>
      }
    />
  )
}
