'use client'
import { useRouter } from 'next/navigation'
import { type ReactElement, useState } from 'react'
import { useRemoveActivity } from '@/components/activity'
import { ErrorBox } from '@/components/ui'
import { Figures } from '@/features/activity/card/Figures'
import { useFacts } from '@/features/activity/card/useFacts'
import { RoutePicture } from '@/features/activity/map/RoutePicture'
import { placesOf } from '@/features/activity/map/way/lines/wayLines'
import { Layout } from '@/features/activity/panel/Layout'
import { Correct } from '@/features/activity/parts/panel/Correct'
import { useSavedWay } from '@/features/activity/parts/useSavedWay'
import { WayGraphs } from '@/features/activity/route/WayGraphs'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/pages/goBack'
import { BackOver } from './BackOver'
import { SavedCorner } from './SavedCorner'
import { SavedHead } from './SavedHead'

// One that is over: its way first, the same card under it, and the hill and the speed further down. A tap on the way opens what
// happened there.
export function SavedView({ id }: { id: string }): ReactElement | null {
  const { t } = useApp()
  const router = useRouter()
  const removeOne = useRemoveActivity()
  const factsOf = useFacts()
  const { item, way, profile, corrections, correcting, error, reload } = useSavedWay(id)
  const [isUp, setUp] = useState(false)
  // the place on the way that a finger reads on a graph
  const [at, setAt] = useState<number | null>(null)

  if (!item || !way || !profile) return error ? <ErrorBox error={error} onRetry={reload} t={t} /> : null
  const { kind, distanceM: metres, seconds, climbM, kcal } = item
  const { track } = way
  const { isOpen, chosen, handles, touch, close } = correcting
  const { stretch = null, focus = null } = chosen ?? {}
  const read = isOpen ? null : at

  async function remove(): Promise<void> {
    if (item && (await removeOne(item))) goBack(router, '/activity')
  }

  return (
    <Layout
      size={isOpen ? 'going' : 'saved'}
      isUp={isUp && !isOpen}
      onUp={isOpen ? undefined : setUp}
      picture={(room) => (
        <RoutePicture
          room={room}
          way={way}
          at={read === null ? null : placesOf(track)[read]}
          marked={read === null ? stretch : { from: 0, to: way.at[read] ?? 0 }}
          focus={focus}
          handles={handles}
          touch={touch}
        />
      )}
      over={
        <>
          <BackOver onBack={isOpen ? close : undefined} />
          <SavedCorner {...{ correcting, corrections }} onRemove={() => void remove()} />
        </>
      }
    >
      {isOpen ? (
        <Correct {...{ item, way, profile, correcting }} />
      ) : (
        <>
          <SavedHead item={item} />
          <Figures metres={metres} seconds={seconds} facts={factsOf({ kind, metres, seconds, climbM, kcal })} />
          <WayGraphs profile={profile} metres={metres} seconds={seconds} at={read} onAt={setAt} />
        </>
      )}
    </Layout>
  )
}
