'use client'
import { type ReactElement, useState } from 'react'
import { ACTIVITY_LIMITS } from '@/config/activity'
import type { DetailOf } from '@/domain/activity'
import { Layout } from '@/features/activity/panel/Layout'
import { Pool } from '@/features/activity/picture/Pool'
import { Stage } from '@/features/activity/picture/Stage'
import { PoolSheet } from '@/features/activity/live/PoolSheet'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'
import { haptic } from '@/page/native/haptics'
import { LiveFoot } from './LiveFoot'
import type { LiveProps } from './liveProps'
import { Numbers } from './Numbers'
import { Three } from './Three'

// There and back, so that the phone lies at one end only.
const BOTH_WAYS = 2

export function PoolLive({ going, last, isUp, onUp }: LiveProps): ReactElement | null {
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
  const compared = before > lengths ? t('act.pool.toMatch', { n: before - lengths }) : t('act.matched')
  return (
    <Layout
      size="going"
      isUp={isUp}
      onUp={onUp}
      picture={(room) => (
        <Stage room={room} title={t('act.pool.of', { n: fmt.num(poolM) })} about={before ? compared : null}>
          <Pool lengths={lengths} last={before} />
        </Stage>
      )}
      foot={<LiveFoot going={going} main={{ label: t('act.pool.add'), run: add }} />}
    >
      <Numbers
        main={fmt.num(metres, 0)}
        unit="m"
        about={isPaused ? t('act.paused') : t(lengths === 1 ? 'act.length' : 'act.lengths', { n: lengths })}
        second={clockText(seconds)}
      />
      <Three
        facts={[
          { value: metres ? clockText(seconds / (metres / 100)) : '–', name: t('act.per100') },
          { value: String(before || '–'), name: t('act.before') },
        ]}
      />
      <button
        type="button"
        className="act-row"
        disabled={!lengths}
        onClick={() => change({ lengths: Math.max(0, lengths - BOTH_WAYS) })}
      >
        {t('act.pool.less')}
      </button>
      <button type="button" className="act-row" onClick={() => setPool(true)}>
        <span className="flex-1">{t('act.pool.long')}</span>
        <span className="act-quiet num">{fmt.num(poolM)} m</span>
      </button>
      <PoolSheet
        open={isPool}
        poolM={poolM}
        onClose={() => setPool(false)}
        onSave={(long) => change({ poolM: long })}
      />
    </Layout>
  )
}
