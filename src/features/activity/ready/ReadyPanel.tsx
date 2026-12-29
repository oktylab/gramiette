'use client'
import { type ReactElement, useState } from 'react'
import type { ActivityLine } from '@/contracts/activities'
import { type ActivityKind, isRoute } from '@/domain/activity'
import { useStart } from '@/features/activity/live/useStart'
import { Layout } from '@/features/activity/panel/Layout'
import { lastOf } from '@/features/activity/useActivities'
import { useApp } from '@/page/app/useApp'
import { recorder } from '@/page/recording/Recorder'
import { AskPlace } from './AskPlace'
import { KindList } from './KindList'
import { KindPicker } from './KindPicker'
import { PastList } from './PastList'
import { ReadyPicture } from './ReadyPicture'
import { useKinds } from './useKinds'
import { WeekLine } from './WeekLine'

type Shown = 'start' | 'past' | 'kinds'

// The start: one kind is chosen, and one button begins. What was done, and every other kind, are in the same panel.
export function ReadyPanel({ list }: { list: ActivityLine[] }): ReactElement {
  const { t } = useApp()
  const { kind, choose, near } = useKinds(list)
  const { start, saving } = useStart()
  const [shown, setShown] = useState<Shown>('start')
  const [isAsking, setAsking] = useState(false)

  async function begin(): Promise<void> {
    const mustAsk = isRoute(kind) && (await recorder.places.allowed().catch(() => 'no')) === 'unasked'
    if (mustAsk) setAsking(true)
    else start(kind)
  }
  function pick(next: ActivityKind): void {
    choose(next)
    setShown('start')
  }

  const label = kind === 'other' ? t('act.start') : t('act.startKind', { kind: t(`act.kind.${kind}`).toLowerCase() })
  return (
    <Layout
      size="ready"
      isUp={shown !== 'start'}
      onUp={(isUp) => setShown(isUp ? 'past' : 'start')}
      picture={(room) => <ReadyPicture room={room} kind={kind} last={lastOf(list, kind)} />}
      foot={
        <>
          {shown !== 'kinds' && (
            <KindPicker kind={kind} near={near} onChoose={choose} onMore={() => setShown('kinds')} />
          )}
          <button type="button" className="act-main" disabled={saving} onClick={() => void begin()}>
            {label}
          </button>
        </>
      }
    >
      {shown === 'kinds' ? (
        <KindList kind={kind} onChoose={pick} />
      ) : (
        <>
          <WeekLine list={list} onOpen={() => setShown(shown === 'past' ? 'start' : 'past')} />
          {shown === 'past' && <PastList list={list} />}
        </>
      )}
      <AskPlace
        open={isAsking}
        onClose={() => setAsking(false)}
        onAnswer={() => {
          setAsking(false)
          start(kind)
        }}
      />
    </Layout>
  )
}
