import type { ReactElement } from 'react'
import { useWay } from '@/components/activity'
import { Icon } from '@/components/ui'
import { useWayInk } from '@/features/activity/map/way/ink/useWayInk'
import { useApp } from '@/page/app/useApp'
import type { Correcting } from '@/features/activity/parts/useCorrecting'
import type { SavedWay } from '@/features/activity/parts/useParts'
import { PartHead } from './PartHead'
import { useClock } from './useClock'

interface PointPanelProps {
  way: SavedWay
  point: number
  startedAt: string
  correcting: Correcting
}

// One point of the line: pulled on the map, put where the next tap is, or taken out.
export function PointPanel({ way, point, startedAt, correcting }: PointPanelProps): ReactElement {
  const { t } = useApp()
  const ink = useWayInk()
  const units = useWay()
  const clock = useClock(way.fixes, startedAt)
  const { chosen, back, on, startPutting, removePoint } = correcting
  const isPutting = !!chosen?.isPutting
  const off = way.fixes.acc[point] ?? 0
  return (
    <div className="part" data-seen>
      <PartHead
        sign={<span className="part-ball" style={{ color: ink.along[1] }} />}
        name={t('act.part.point')}
        about={[clock(point), off ? `± ${units.height(off)}` : ''].filter(Boolean).join(' · ')}
      >
        <button
          type="button"
          className="iconbtn"
          aria-label={t('common.previous')}
          disabled={!back}
          onClick={() => back?.()}
        >
          <Icon name="chevronLeft" />
        </button>
        <button type="button" className="iconbtn" aria-label={t('common.next')} disabled={!on} onClick={() => on?.()}>
          <Icon name="chevronRight" />
        </button>
      </PartHead>
      <div className="part-two">
        <button
          type="button"
          className={isPutting ? 'btn primary' : 'btn'}
          aria-pressed={isPutting}
          onClick={startPutting}
        >
          <Icon name="crosshair" />
          {t(isPutting ? 'act.part.tap' : 'act.part.move')}
        </button>
        <button type="button" className="btn" onClick={removePoint}>
          <Icon name="trash" />
          {t('act.part.remove')}
        </button>
      </div>
    </div>
  )
}
