'use client'
import { type ReactElement, useState } from 'react'
import type { DetailOf } from '@/domain/activity'
import { sum } from '@/domain/numbers'
import { Layout } from '@/features/activity/panel/Layout'
import { Bars } from '@/features/activity/picture/Bars'
import { pairs } from '@/features/activity/picture/barGroups'
import { Stage } from '@/features/activity/picture/Stage'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'
import { haptic } from '@/page/native/haptics'
import { LiveFoot } from './LiveFoot'
import type { LiveProps } from './liveProps'
import { Numbers } from './Numbers'
import { SetRows } from './SetRows'

// Push-ups and pull-ups: the whole picture counts one with each tap, by hand, nose or chin.
export function RepsLive({ going, last, isUp, onUp }: LiveProps): ReactElement {
  const { t, fmt } = useApp()
  const { item, seconds, isPaused, save } = going
  const { sets } = detailOf(going)
  const [count, setCount] = useState(0)
  const [restFrom, setRestFrom] = useState<number | null>(null)
  const before = last?.detail.way === 'reps' ? last.detail.sets : []
  const toMatch = (before[sets.length] ?? 0) - count
  const isResting = restFrom !== null && count === 0
  const withThis = (): DetailOf<'reps'> => ({ way: 'reps', v: 1, sets: count ? [...sets, count] : sets })

  function add(): void {
    haptic('step')
    setCount(count + 1)
  }
  function finishSet(): void {
    if (!count) return
    haptic('done')
    save(withThis())
    setCount(0)
    setRestFrom(seconds)
  }

  const compared = toMatch > 0 ? t('act.toMatch', { n: toMatch }) : t('act.matched')
  const bars = pairs(sets, before, count)
  return (
    <Layout
      size="going"
      isUp={isUp}
      onUp={onUp}
      picture={(room) => (
        <Stage
          room={room}
          title={t('act.setN', { n: sets.length + 1 })}
          about={count ? compared : t('act.reps.tap')}
          onCount={isPaused ? undefined : { label: t('act.reps.one'), run: add }}
        >
          <Bars groups={[{ key: item.kind, unit: 'times', bars }]} label={(value) => fmt.num(value, 0)} />
        </Stage>
      )}
      foot={<LiveFoot going={going} main={{ label: t('act.setDone'), run: finishSet }} unsaved={withThis} />}
    >
      <Numbers
        main={isResting ? clockText(seconds - restFrom) : count}
        unit={isResting && t('act.rest')}
        about={isPaused ? t('act.paused') : t('act.together')}
        second={fmt.num(sum(sets) + count, 0)}
      />
      <SetRows now={sets} before={before} say={(value) => fmt.num(value, 0)} />
      {count > 0 && (
        <button type="button" className="act-row" onClick={() => setCount(count - 1)}>
          {t('act.reps.less')}
        </button>
      )}
    </Layout>
  )
}

const detailOf = ({ item: { detail } }: LiveProps['going']): DetailOf<'reps'> =>
  detail.way === 'reps' ? detail : { way: 'reps', v: 1, sets: [] }
