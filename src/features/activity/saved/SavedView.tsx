'use client'
import { type ReactElement, useMemo, useState } from 'react'
import { useWay } from '@/components/activity'
import { ErrorBox } from '@/components/ui'
import { isRoute } from '@/domain/activity'
import { activities, type ActivityLine } from '@/contracts/activities'
import type { Stretch } from '@/features/activity/map/wayLines'
import { Layout, type Room } from '@/features/activity/panel/Layout'
import { lastOf } from '@/features/activity/useActivities'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { kilometres } from '@/rules/activity/kilometres'
import { profileOf } from '@/rules/activity/profile'
import { BackOver } from './BackOver'
import { CutPanel } from './CutPanel'
import { SavedPanel } from './SavedPanel'
import { SavedPicture } from './SavedPicture'
import { useLook } from './useLook'

// The same page for every kind: the picture, one number, one sentence, one graph, and at its end what can be done with it.
export function SavedView({ id, list }: { id: string; list: ActivityLine[] }): ReactElement | null {
  const { t } = useApp()
  const { unitM } = useWay()
  const { data, error, reload } = useAnswer(activities.get, { params: { id } })
  const look = useLook()
  const [isUp, setUp] = useState(false)
  const [kept, setKept] = useState<Stretch | null>(null)
  const track = data?.item.track ?? null
  const profile = useMemo(() => track && profileOf(track), [track])
  const kms = useMemo(() => (track ? kilometres(track, unitM) : []), [track, unitM])

  if (!data) return error ? <ErrorBox error={error} onRetry={() => void reload()} t={t} /> : null
  const { item } = data
  const hasMore = !!(isRoute(item.kind) ? track : item.detail)
  const last = lastOf(list, item.kind, item.startedAt)
  const picture = (room: Room): ReactElement => (
    <SavedPicture room={room} item={item} last={last} look={look} kms={kms} kept={kept} />
  )
  if (kept && track)
    return <CutPanel id={id} track={track} kept={kept} onKept={setKept} onEnd={() => setKept(null)} picture={picture} />
  return (
    <Layout size="saved" isUp={isUp} onUp={hasMore ? setUp : undefined} picture={picture} over={<BackOver />}>
      <SavedPanel
        item={item}
        list={list}
        last={last}
        profile={profile}
        kms={kms}
        look={look}
        onCut={track ? () => setKept({ from: 0, to: track.t.length - 1 }) : undefined}
      />
    </Layout>
  )
}
