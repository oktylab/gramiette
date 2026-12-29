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
import { LiveFoot } from '@/features/activity/live/LiveFoot'
import type { LiveProps } from '@/features/activity/live/liveProps'
import { Numbers } from '@/features/activity/live/Numbers'
import { TakeBack } from './TakeBack'
import { LEAST_ROUND } from './RoundsLive.const'

interface Phase {
  isRest: boolean
  /** seconds of the activity when it began */
  since: number
  /** the same of the round before a rest */
  began?: number
}

// Rope, trampoline and whatever else goes in rounds. All times are those of the clock, so a pause stops them too.
export function RoundsLive({ going, last }: LiveProps): ReactElement {
  const { t } = useApp()
  const { item, seconds, isPaused, save } = going
  const { detail } = item
  const rounds = detail.way === 'rounds' ? detail.rounds : []
  // what was counted before this screen opened is rounds and rests that are over
  const [phase, setPhase] = useState<Phase>(() => ({ isRest: false, since: rounds.length ? seconds : 0 }))
  const { isRest, since, began } = phase
  const lasted = Math.max(0, Math.round(seconds - since))
  const before = last?.detail.way === 'rounds' ? last.detail.rounds : []
  const lastTime = before[rounds.length]
  const withThis = (): DetailOf<'rounds'> => ({
    way: 'rounds',
    v: 1,
    rounds: !isRest && lasted >= LEAST_ROUND ? [...rounds, lasted] : rounds,
  })

  function next(): void {
    haptic('done')
    if (!isRest) save(withThis())
    setPhase({ isRest: !isRest, since: seconds, ...(!isRest && { began: since }) })
  }
  // the round goes on as if it had not been ended
  function takeBack(): void {
    haptic('off')
    save({ way: 'rounds', v: 1, rounds: rounds.slice(0, -1) })
    setPhase({ isRest: false, since: began ?? seconds })
  }

  const compared = lastTime ? t('act.lastTime', { what: clockText(lastTime) }) : null
  const bars = pairs(rounds, before, isRest ? undefined : lasted)
  return (
    <Layout
      size="going"
      picture={(room) => (
        <Stage
          room={room}
          title={isRest ? t('act.resting') : t('act.roundN', { n: rounds.length + 1 })}
          about={isRest ? null : compared}
        >
          <Bars groups={[{ key: item.kind, unit: 'seconds', bars }]} label={clockText} />
        </Stage>
      )}
      over={isRest && !isPaused && <TakeBack onBack={takeBack} />}
      foot={
        <LiveFoot
          going={going}
          main={{ label: t(isRest ? 'act.nextRound' : 'act.roundDone'), run: next }}
          begun={withThis}
        />
      }
    >
      <Numbers
        main={clockText(lasted)}
        about={isPaused ? t('act.paused') : t('act.together')}
        second={clockText(sum(rounds) + (isRest ? 0 : lasted))}
      />
    </Layout>
  )
}
