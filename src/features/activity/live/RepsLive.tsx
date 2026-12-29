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
import { TakeBack } from './TakeBack'

// Push-ups and pull-ups: the whole picture counts one with each tap, by hand, nose or chin.
export function RepsLive({ going, last }: LiveProps): ReactElement {
  const { t, fmt } = useApp()
  const { item, seconds, isPaused, save } = going
  const { sets } = detailOf(going)
  const [count, setCount] = useState(0)
  const [restFrom, setRestFrom] = useState<number | null>(null)
  const before = last?.detail.way === 'reps' ? last.detail.sets : []
  const lastTime = before[sets.length]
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

  // the last one, or the whole set that was just finished
  function takeBack(): void {
    haptic('off')
    if (count) return setCount(count - 1)
    save({ way: 'reps', v: 1, sets: sets.slice(0, -1) })
    setCount(sets.at(-1) ?? 0)
    setRestFrom(null)
  }

  const isUntouched = !count && !sets.length
  const left = (lastTime ?? 0) - count
  const compared = left > 0 ? t('act.toMatch', { n: left }) : null
  const bars = pairs(sets, before, count)
  return (
    <Layout
      size="going"
      picture={(room) => (
        <Stage
          room={room}
          title={t('act.setN', { n: sets.length + 1 })}
          about={isUntouched ? t('act.reps.tap') : compared}
          onCount={isPaused ? undefined : { label: t('act.reps.one'), run: add }}
        >
          <Bars groups={[{ key: item.kind, unit: 'times', bars }]} label={(value) => fmt.num(value, 0)} />
        </Stage>
      )}
      over={!isUntouched && !isPaused && <TakeBack onBack={takeBack} />}
      foot={<LiveFoot going={going} main={{ label: t('act.setDone'), run: finishSet }} begun={withThis} />}
    >
      <Numbers
        main={isResting ? clockText(seconds - restFrom) : count}
        unit={isResting && t('act.rest')}
        about={isPaused ? t('act.paused') : t('act.together')}
        second={fmt.num(sum(sets) + count, 0)}
      />
    </Layout>
  )
}

const detailOf = ({ item: { detail } }: LiveProps['going']): DetailOf<'reps'> =>
  detail.way === 'reps' ? detail : { way: 'reps', v: 1, sets: [] }
