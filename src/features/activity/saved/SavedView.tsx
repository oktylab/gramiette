'use client'
import { type ReactElement, useMemo, useState } from 'react'
import { useWay } from '@/components/activity'
import { ErrorBox } from '@/components/ui'
import { lineOf } from '@/domain/activity'
import { activities, type ActivityLine } from '@/contracts/activities'
import { Layout } from '@/features/activity/panel/Layout'
import { lastOf } from '@/features/activity/lastOf'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { kilometres } from '@/rules/activity/kilometres'
import { profileOf } from '@/rules/activity/profile'
import { BackOver } from './BackOver'
import { SavedMenu } from './SavedMenu'
import { SavedPanel } from './SavedPanel'
import { SavedPicture } from './SavedPicture'
import { useLook } from './useLook'

// The same page for every kind: the picture, one number, one sentence, one graph and the facts.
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
  return (
    <Layout
      size="saved"
      isUp={isUp}
      onUp={setUp}
      picture={(room) => <SavedPicture room={room} item={item} last={last} look={look} kms={kms} />}
      over={
        <>
          <BackOver />
          <SavedMenu item={item} />
        </>
      }
    >
      <SavedPanel item={item} list={list} last={last} profile={profile} kms={kms} look={look} />
    </Layout>
  )
}
