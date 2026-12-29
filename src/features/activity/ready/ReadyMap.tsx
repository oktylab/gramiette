'use client'
import { type ReactElement, useEffect } from 'react'
import type { ActivityKind } from '@/domain/activity'
import { RoutePicture } from '@/features/activity/map/RoutePicture'
import type { Room } from '@/features/activity/panel/Layout'
import { usePlaceAllowed } from '@/page/recording/usePlaceAllowed'
import { whereabouts } from '@/page/recording/Whereabouts'
import { FirstStage } from './FirstStage'

// The streets around somebody who may be placed.
export function ReadyMap({ room, kind }: { room: Room; kind: ActivityKind }): ReactElement {
  const { allowed, change } = usePlaceAllowed()
  useEffect(() => {
    if (allowed === 'yes') whereabouts.look()
  }, [allowed])
  const onAllow = allowed === null || allowed === 'yes' ? undefined : change
  const empty = <FirstStage room={room} kind={kind} onAllow={onAllow} />
  return <RoutePicture room={room} track={null} isLive empty={empty} />
}
