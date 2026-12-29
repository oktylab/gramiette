'use client'
import { type ReactElement, useMemo, useState } from 'react'
import { useWay } from '@/components/activity'
import { ErrorBox } from '@/components/ui'
import { lineOf } from '@/domain/activity'
import { activities, type ActivityLine } from '@/contracts/activities'
import { Layout, type Room } from '@/features/activity/panel/Layout'
import { lastOf } from '@/features/activity/useActivities'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { kilometres } from '@/rules/activity/kilometres'
import { profileOf } from '@/rules/activity/profile'
import { BackOver } from './BackOver'
import { SavedPanel } from './SavedPanel'
import { SavedPicture } from './SavedPicture'
import { useLook } from './useLook'

// The same page for every kind: the picture, one number, one sentence, one graph, and at its end what can be done with it.
export function SavedView({ id, list }: { id: string; list: ActivityLine[] }): ReactElement | null {
  const { t } = useApp()
  const { unitM } = useWay()
  const { data, error, reload } = useAnswer(activities.get, { params: { id } })
  const look = useLook()
  const [isUp, setUp] = useState(true)
  const track = lineOf(data?.item.track ?? null)
  const profile = useMemo(() => track && profileOf(track), [track])
  const kms = useMemo(() => (track ? kilometres(track, unitM) : []), [track, unitM])

  if (!data) return error ? <ErrorBox error={error} onRetry={() => void reload()} t={t} /> : null
  const { item } = data
  const last = lastOf(list, item.kind, item.startedAt)
  const picture = (room: Room): ReactElement => (
    <SavedPicture room={room} item={item} last={last} look={look} kms={kms} />
  )
  return (
    <Layout size="saved" isUp={isUp} onUp={setUp} picture={picture} over={<BackOver />}>
      <SavedPanel item={item} list={list} last={last} profile={profile} kms={kms} look={look} />
    </Layout>
  )
}
