'use client'
import { type ReactElement, useState } from 'react'
import type { ActivityLine } from '@/contracts/activities'
import type { ActivityKind } from '@/domain/activity'
import { useStart } from '@/features/activity/live/useStart'
import { Layout } from '@/features/activity/panel/Layout'
import { lastOf } from '@/features/activity/lastOf'
import { useMapFirst } from '@/features/activity/map/area/useMapFirst'
import { useApp } from '@/page/app/useApp'
import { KindGrid } from './KindGrid'
import { KindPicker } from './KindPicker'
import { Past } from './Past'
import { ReadyPicture } from './ReadyPicture'
import { useKinds } from './useKinds'
import { WeekLine } from './WeekLine'

type Shown = 'start' | 'past' | 'kinds'

// The start: one kind is chosen, and one button begins. What was done, and every other kind, are in the same panel.
export function ReadyPanel({ list }: { list: ActivityLine[] }): ReactElement {
  const { t } = useApp()
  const { kind, choose, near } = useKinds(list)
  const { start, saving } = useStart()
  const mapFirst = useMapFirst(kind)
  const [shown, setShown] = useState<Shown>('start')
  const hasPast = list.length > 0
  const isKinds = shown === 'kinds'

  function pick(next: ActivityKind): void {
    choose(next)
    setShown('start')
  }

  const label = kind === 'other' ? t('act.start') : t('act.startKind', { kind: t(`act.kind.${kind}`).toLowerCase() })
  return (
    <Layout
      size="ready"
      isUp={shown !== 'start'}
      onUp={hasPast || isKinds ? (isUp) => setShown(isUp ? 'past' : 'start') : undefined}
      picture={(room) => <ReadyPicture room={room} kind={kind} last={lastOf(list, kind)} />}
      foot={
        <>
          {!isKinds && <KindPicker kind={kind} near={near} onChoose={choose} onMore={() => setShown('kinds')} />}
          <button type="button" className="act-main" disabled={saving} onClick={mapFirst?.open ?? (() => start(kind))}>
            {mapFirst?.label ?? label}
          </button>
        </>
      }
    >
      {isKinds && <KindGrid kind={kind} onChoose={pick} />}
      {hasPast && !isKinds && (
        <>
          <WeekLine
            list={list}
            isOpen={shown === 'past'}
            onOpen={() => setShown(shown === 'past' ? 'start' : 'past')}
          />
          <Past list={list} kind={kind} isOpen={shown === 'past'} />
        </>
      )}
    </Layout>
  )
}
