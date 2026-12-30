'use client'
import { useRouter } from 'next/navigation'
import { type ReactElement, useState } from 'react'
import { useRemoveActivity } from '@/components/activity'
import { ErrorBox } from '@/components/ui'
import { EditOver } from '@/features/activity/edit/EditOver'
import { EditPanel } from '@/features/activity/edit/EditPanel'
import { RoutePicture } from '@/features/activity/map/RoutePicture'
import { placesOf } from '@/features/activity/map/way/lines/wayLines'
import { Layout } from '@/features/activity/panel/Layout'
import { useSavedWay } from '@/features/activity/parts/useSavedWay'
import { WayGraph } from '@/features/activity/route/WayGraph'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/pages/goBack'
import { BackOver } from './BackOver'
import { SavedChanges } from './SavedChanges'
import { SavedFacts } from './SavedFacts'
import { SavedHead } from './SavedHead'
import { useOffersMap } from './useOffersMap'

// One that is over: its way first, the same card under it, and how it went on further down. What changes it
// stands at the very end, and the map is only looked at until somebody asks to edit.
export function SavedView({ id }: { id: string }): ReactElement | null {
  const { t } = useApp()
  const router = useRouter()
  const removeOne = useRemoveActivity()
  const { item, way, profile, editing, error, reload } = useSavedWay(id)
  const offersMaps = useOffersMap(way?.track ?? null)
  const [isUp, setUp] = useState(false)
  // the place on the way that a finger reads on a graph
  const [at, setAt] = useState<number | null>(null)

  if (!item || !way || !profile) return error ? <ErrorBox error={error} onRetry={reload} t={t} /> : null
  const { track } = way
  const { isOpen, marked, edge, focus, bendable, touch, open, close } = editing
  const read = isOpen ? null : at
  const readPlace = read === null ? null : placesOf(track)[read]
  const pull = (up: boolean): void => {
    setUp(up)
    setAt(null)
  }

  async function remove(): Promise<void> {
    if (item && (await removeOne(item))) goBack(router, '/activity')
  }

  return (
    <Layout
      size={isOpen ? 'editing' : 'saved'}
      isUp={isUp && !isOpen}
      onUp={isOpen ? undefined : pull}
      picture={(room) => (
        <RoutePicture
          room={room}
          way={way}
          began={way.recordedAt}
          at={isOpen ? edge : readPlace}
          marked={marked}
          focus={focus}
          bendable={bendable}
          touch={isOpen ? touch : null}
          offersMaps={offersMaps && !isOpen}
        />
      )}
      over={isOpen ? <EditOver item={item} onDone={close} /> : <BackOver />}
    >
      {isOpen ? (
        <EditPanel {...{ way, editing }} />
      ) : (
        <>
          <SavedHead item={item} />
          <SavedFacts item={item} />
          <WayGraph {...{ item, way, profile }} at={read} onAt={setAt} />
          <SavedChanges item={item} onEdit={open} onRemove={() => void remove()} />
        </>
      )}
    </Layout>
  )
}
