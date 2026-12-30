'use client'
import { type ReactElement, useState, useSyncExternalStore } from 'react'
import type { ActivityLine } from '@/contracts/activities'
import { Facts } from '@/features/activity/card/Facts'
import { useStart } from '@/features/activity/live/useStart'
import { useMapFirst } from '@/features/activity/map/area/useMapFirst'
import { isPlaceOff } from '@/features/activity/map/here/isPlaceOff'
import { RoutePicture } from '@/features/activity/map/RoutePicture'
import { Layout } from '@/features/activity/panel/Layout'
import { useApp } from '@/page/app/useApp'
import { whereabouts } from '@/page/recording/Whereabouts'
import { PastList } from './PastList'
import { useWeek } from './useWeek'
import { WeekHead } from './WeekHead'

// Before somebody goes: where they are, what this week came to, and one button. The app finds out by itself what they do.
export function ReadyPanel({ list }: { list: ActivityLine[] }): ReactElement {
  const { t } = useApp()
  const { start, saving } = useStart()
  // the button that turns it on is on the map
  const isOff = useSyncExternalStore(whereabouts.subscribe, isPlaceOff, () => false)
  const mapFirst = useMapFirst()
  const { about, facts } = useWeek(list)
  const [isUp, setUp] = useState(false)
  const onUp = list.length ? setUp : undefined
  return (
    <Layout
      size="ready"
      isUp={isUp}
      onUp={onUp}
      picture={(room) => <RoutePicture room={room} way={null} isLive offersMaps />}
      foot={
        !isOff && (
          <button type="button" className="act-main" disabled={saving} onClick={mapFirst?.open ?? start}>
            {mapFirst?.label ?? t('act.start')}
          </button>
        )
      }
    >
      <WeekHead about={about} isOpen={isUp} onOpen={onUp} />
      <Facts facts={facts} />
      <PastList list={list} isOpen={isUp} />
    </Layout>
  )
}
