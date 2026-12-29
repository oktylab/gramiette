import type { ReactElement } from 'react'
import type { Activity, ActivityLine } from '@/contracts/activities'
import { RoutePicture } from '@/features/activity/map/RoutePicture'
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
  const { track, detail, distanceM, climbM } = item
  const { at, km, line } = look
  if (detail.way !== 'route')
    return (
      <Stage room={room}>
        <DonePicture item={item} last={last} chosen={line} />
      </Stage>
    )
  const gone = at === null ? null : { from: 0, to: at }
  const chosen = km === null ? gone : (kms[km] ?? null)
  const place = track && at !== null ? { lat: track.lat[at] ?? 0, lon: track.lon[at] ?? 0 } : null
  const climbPerKm = distanceM ? ((climbM ?? 0) / distanceM) * 1000 : 0
  return (
    <RoutePicture
      room={room}
      track={track}
      here={place}
      marked={kept ?? chosen}
      climbPerKm={climbPerKm}
      empty={
        <Stage room={room}>
          <KindMark kind={item.kind} />
        </Stage>
      }
    />
  )
}
