'use client'
import { type ReactElement, useEffect, useState } from 'react'
import type { ActivityKind } from '@/domain/activity'
import { RoutePicture } from '@/features/activity/map/RoutePicture'
import type { Room } from '@/features/activity/panel/Layout'
import { recorder } from '@/page/recording/Recorder'
import type { Place } from '@/rules/activity/distance'
import { FirstStage } from './FirstStage'

// The streets around somebody who may be placed. Nobody is asked here, and before the first route there is no map.
export function ReadyMap({ room, kind }: { room: Room; kind: ActivityKind }): ReactElement {
  const [here, setHere] = useState<Place | null>(null)
  useEffect(() => {
    let isOpen = true
    void recorder.places.here().then(
      (place) => isOpen && setHere(place),
      () => null,
    )
    return () => {
      isOpen = false
    }
  }, [])
  return <RoutePicture room={room} track={null} here={here} isLive empty={<FirstStage room={room} kind={kind} />} />
}
