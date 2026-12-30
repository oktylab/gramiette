'use client'
import { useRouter } from 'next/navigation'
import { type ReactElement, useState } from 'react'
import { useRemoveActivity } from '@/components/activity'
import { ErrorBox, IconButton } from '@/components/ui'
import { Figures } from '@/features/activity/card/Figures'
import { useFacts } from '@/features/activity/card/useFacts'
import { RoutePicture } from '@/features/activity/map/RoutePicture'
import { Layout } from '@/features/activity/panel/Layout'
import { WayGraphs } from '@/features/activity/route/WayGraphs'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/pages/goBack'
import { BackOver } from './BackOver'
import { SavedHead } from './SavedHead'
import { useSavedWay } from './useSavedWay'

// One that is over: the same card, with the hill and the speed of the way under it.
export function SavedView({ id }: { id: string }): ReactElement | null {
  const { t } = useApp()
  const router = useRouter()
  const removeOne = useRemoveActivity()
  const factsOf = useFacts()
  const { item, profile, error, reload } = useSavedWay(id)
  const [isUp, setUp] = useState(true)
  // the place on the way that a finger reads on a graph
  const [at, setAt] = useState<number | null>(null)

  if (!item || !profile) return error ? <ErrorBox error={error} onRetry={() => void reload()} t={t} /> : null
  const { track, kind, distanceM: metres, seconds, climbM, kcal } = item

  async function remove(): Promise<void> {
    if (item && (await removeOne(item))) goBack(router, '/activity')
  }

  return (
    <Layout
      size="saved"
      isUp={isUp}
      onUp={setUp}
      picture={(room) => (
        <RoutePicture
          room={room}
          track={track}
          at={at === null ? null : { lat: track.lat[at] ?? 0, lon: track.lon[at] ?? 0 }}
          marked={at === null ? null : { from: 0, to: at }}
        />
      )}
      over={
        <>
          <BackOver />
          <div className="act-corner more">
            <IconButton icon="trash" label={t('common.delete')} onClick={() => void remove()} />
          </div>
        </>
      }
    >
      <SavedHead item={item} />
      <Figures metres={metres} seconds={seconds} facts={factsOf({ kind, metres, seconds, climbM, kcal })} />
      <WayGraphs profile={profile} metres={metres} seconds={seconds} at={at} onAt={setAt} />
    </Layout>
  )
}
