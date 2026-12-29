'use client'
import { type ReactElement, useEffect, useState } from 'react'
import type { ActivityKind } from '@/domain/activity'
import { RoutePicture } from '@/features/activity/map/RoutePicture'
import type { Room } from '@/features/activity/panel/Layout'
import { recorder } from '@/page/recording/Recorder'
import { usePlaceAllowed } from '@/page/recording/usePlaceAllowed'
import type { Place } from '@/rules/activity/distance'
import { FirstStage } from './FirstStage'

// The streets around somebody who may be placed.
export function ReadyMap({ room, kind }: { room: Room; kind: ActivityKind }): ReactElement {
  const [here, setHere] = useState<Place | null>(null)
  const { allowed, change } = usePlaceAllowed()
  useEffect(() => {
    let isOpen = true
    void recorder.places.here().then(
      (place) => isOpen && setHere(place),
      () => null,
    )
    return () => {
      isOpen = false
    }
  }, [allowed])
  const onAllow = allowed === null || allowed === 'yes' ? undefined : change
  const empty = <FirstStage room={room} kind={kind} onAllow={onAllow} />
  return <RoutePicture room={room} track={null} here={here} isLive empty={empty} />
}
