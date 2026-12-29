'use client'
import type { ReactElement } from 'react'
import { useWay } from '@/components/activity'
import { Stepper } from '@/components/ui'
import { ACTIVITY_LIMITS } from '@/config/activity'
import type { MillLeg } from '@/domain/activity'
import { tenths } from '@/domain/numbers'
import { Layout } from '@/features/activity/panel/Layout'
import { Belt } from '@/features/activity/picture/Belt'
import { Stage } from '@/features/activity/picture/Stage'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'
import { changeLeg, measureMill } from '@/rules/activity/mill'
import { LiveFoot } from './LiveFoot'
import type { LiveProps } from './liveProps'
import { Numbers } from './Numbers'
import { Three } from './Three'

export function MillLive({ going, last, isUp, onUp }: LiveProps): ReactElement | null {
  const { t, fmt } = useApp()
  const way = useWay()
  const { item, seconds, isPaused, save } = going
  const { detail } = item
  if (detail.way !== 'mill') return null
  const { legs } = detail
  const { kmh, slope } = legs.at(-1) ?? { kmh: 0, slope: 0 }
  const { metres, climb } = measureMill(legs, seconds)
  const before = last?.detail.way === 'mill' ? { legs: last.detail.legs, seconds: last.seconds } : null
  const change = (part: Partial<MillLeg>): void =>
    save({ way: 'mill', v: 1, legs: changeLeg(legs, { kmh, slope, ...part, at: Math.round(seconds) }) })

  return (
    <Layout
      size="mill"
      isUp={isUp}
      onUp={onUp}
      picture={(room) => (
        <Stage room={room} title={`${way.speed(kmh)} ${way.speedUnit}`} about={t('act.mill.set')}>
          <Belt now={{ legs, seconds }} last={before} />
        </Stage>
      )}
      foot={<LiveFoot going={going} />}
    >
      <Numbers
        main={way.distance(metres, 2)}
        unit={way.unit}
        about={isPaused && t('act.paused')}
        second={clockText(seconds)}
      />
      <div className="act-steps" data-seen>
        <Stepper
          ariaLabel={t('act.speed')}
          value={tenths(way.speedValue(kmh))}
          step={0.5}
          max={tenths(way.speedValue(ACTIVITY_LIMITS.kmh))}
          unit={way.speedUnit}
          onChange={(shown) => change({ kmh: way.toKmh(shown ?? 0) })}
        />
        <Stepper
          ariaLabel={t('act.slope')}
          value={slope}
          max={ACTIVITY_LIMITS.slope}
          unit="%"
          onChange={(percent) => change({ slope: percent ?? 0 })}
        />
      </div>
      <Three
        facts={[
          { value: kmh ? clockText((way.unitM / 1000 / kmh) * 3600) : '–', name: t('act.pace', { unit: way.unit }) },
          { value: way.height(climb), name: t('act.climbed') },
        ]}
      />
      {last?.distanceM ? (
        <p className="act-quiet">
          {t('act.lastTime', {
            what: `${way.distance(last.distanceM)} ${way.unit} ${t('act.in')} ${fmt.num(last.seconds / 60, 0)} min`,
          })}
        </p>
      ) : null}
    </Layout>
  )
}
