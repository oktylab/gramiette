'use client'
import { type ReactElement, useState, useSyncExternalStore } from 'react'
import { durationText } from '@/components/activity/activityText'
import { useWay } from '@/components/activity/useWay'
import { activities, type ActivityLine } from '@/contracts/activities'
import { sum } from '@/domain/numbers'
import { useMapFirst } from '@/features/activity/area/useMapFirst'
import { type Fact, Facts } from '@/features/activity/card/Facts'
import { PanelLayout } from '@/features/activity/panel/PanelLayout'
import { RoutePicture } from '@/features/activity/picture/RoutePicture'
import { invalidate } from '@/page/api/invalidate'
import { ask } from '@/page/api/request'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { haptic } from '@/page/native/device'
import { isPlaceOff } from '@/page/recording/placeState'
import { recorder } from '@/page/recording/Recorder'
import { whereabouts } from '@/page/recording/Whereabouts'
import { PastList } from './PastList'
import { useNotice } from './useNotice'
import { WeekHead } from './WeekHead'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ReadyPanel({ list }: { list: ActivityLine[] }): ReactElement {
  const { t } = useApp()
  const { start, saving } = useStart()
  const isOff = useSyncExternalStore(whereabouts.subscribe, isPlaceOff, isPlaceOff)
  const mapFirst = useMapFirst()
  const { about, facts } = useWeek(list)
  const [isUp, setUp] = useState(false)
  const onUp = list.length ? setUp : undefined
  return (
    <PanelLayout
      size="ready"
      isUp={isUp}
      onUp={onUp}
      picture={(room) => <RoutePicture room={room} way={null} isLive />}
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
    </PanelLayout>
  )
}

interface Week {
  about: string
  facts: Fact[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useStart(): { start: () => void; saving: boolean } {
  const { saving, save } = useSave()
  const notice = useNotice()
  const start = (): void =>
    void save(async () => {
      const body = { date: localISO(), at: new Date().toISOString() }
      const { item } = await ask(activities.start, { body })
      haptic('on')
      await recorder.start({ ...item, notice })
      invalidate(activities)
    })
  return { saving, start }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useWeek(list: ActivityLine[]): Week {
  const { t, fmt } = useApp()
  const way = useWay()
  const from = fmt.weekOf(localISO())
  const items = list.filter(({ date }) => date >= from)
  const all = (of: (item: ActivityLine) => number | null): number => sum(items.map((item) => of(item) ?? 0))
  const burned = fmt.energyNum(all(({ kcal }) => kcal))
  return {
    about: `${fmt.num(items.length, 0)} ${t(items.length === 1 ? 'act.count.one' : 'act.count')}`,
    facts: [
      { name: t('act.fact.far'), ...way.far(all(({ distanceM }) => distanceM)) },
      {
        name: t('act.fact.time'),
        value: durationText(
          all(({ seconds }) => seconds),
          t,
        ),
      },
      { name: t('act.fact.burned'), value: burned, unit: fmt.energyUnit },
    ],
  }
}
