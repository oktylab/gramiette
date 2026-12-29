'use client'
import { type ReactElement, useState } from 'react'
import { ACTIVITY_LIMITS } from '@/config/activity'
import type { DetailOf } from '@/domain/activity'
import { Layout } from '@/features/activity/panel/Layout'
import { Pool } from '@/features/activity/picture/Pool'
import { Stage } from '@/features/activity/picture/Stage'
import { PoolSheet } from './PoolSheet'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'
import { haptic } from '@/page/native/haptics'
import { LiveFoot } from '@/features/activity/live/LiveFoot'
import type { LiveProps } from '@/features/activity/live/liveProps'
import { Numbers } from '@/features/activity/live/Numbers'
import { TakeBack } from './TakeBack'
import { BOTH_WAYS } from './PoolLive.const'

export function PoolLive({ going, last }: LiveProps): ReactElement | null {
  const { t, fmt } = useApp()
  const [isPool, setPool] = useState(false)
  const { item, seconds, isPaused, save } = going
  const { detail } = item
  if (detail.way !== 'pool') return null
  const { poolM, lengths } = detail
  const before = last?.detail.way === 'pool' ? last.detail.lengths : 0
  const metres = poolM * lengths
  const change = (part: Partial<DetailOf<'pool'>>): void => save({ ...detail, ...part })

  function add(): void {
    haptic('done')
    change({ lengths: Math.min(ACTIVITY_LIMITS.lengths, lengths + BOTH_WAYS) })
  }
  function takeBack(): void {
    haptic('off')
    change({ lengths: Math.max(0, lengths - BOTH_WAYS) })
  }
  return (
    <Layout
      size="going"
      picture={(room) => (
        <Stage
          room={room}
          title={t('act.pool.of', { n: fmt.num(poolM) })}
          about={before > lengths ? t('act.toMatch.lengths', { n: before - lengths }) : null}
          onTitle={() => setPool(true)}
        >
          <Pool lengths={lengths} last={before} />
        </Stage>
      )}
      over={lengths > 0 && !isPaused && <TakeBack onBack={takeBack} />}
      foot={<LiveFoot going={going} main={{ label: t('act.pool.add'), run: add }} />}
    >
      <Numbers
        main={fmt.num(metres, 0)}
        unit="m"
        about={isPaused ? t('act.paused') : t(lengths === 1 ? 'act.length' : 'act.lengths', { n: lengths })}
        second={clockText(seconds)}
      />
      <PoolSheet
        open={isPool}
        poolM={poolM}
        onClose={() => setPool(false)}
        onSave={(long) => change({ poolM: long })}
      />
    </Layout>
  )
}
