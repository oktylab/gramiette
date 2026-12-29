'use client'
import 'maplibre-gl/dist/maplibre-gl.css'
import { type ReactElement, useState } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { MapSheet } from './MapSheet'
import { useHeldMap } from './useHeldMap'
import type { MapView } from './WayMap'

interface MapCanvasProps {
  view: MapView
}

export function MapCanvas({ view }: MapCanvasProps): ReactElement {
  const { t } = useApp()
  const { box, isMoved, comeBack } = useHeldMap(view)
  const [isChoosing, setChoosing] = useState(false)

  return (
    <>
      <div ref={box} className="act-box" />
      <div className="act-corner">
        <button
          type="button"
          className="iconbtn"
          aria-label={t('act.map')}
          aria-expanded={isChoosing}
          onClick={() => setChoosing(!isChoosing)}
        >
          <Icon name="layers" />
        </button>
        {(view.isLive || isMoved) && (
          <button
            type="button"
            className="iconbtn"
            aria-pressed={view.isLive ? !isMoved : undefined}
            aria-label={t(view.isLive ? 'act.map.here' : 'act.map.whole')}
            onClick={comeBack}
          >
            <Icon name={view.isLive ? 'gps' : 'frame'} fill={!isMoved} />
          </button>
        )}
      </div>
      <MapSheet open={isChoosing} covered={view.covered.bottom} onClose={() => setChoosing(false)} />
    </>
  )
}
