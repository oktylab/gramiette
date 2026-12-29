'use client'
import 'maplibre-gl/dist/maplibre-gl.css'
import { type ReactElement, useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { MapSheet } from './MapSheet'
import { heldMap } from './HeldMap'
import type { MapView, WayMap } from './WayMap'

interface MapCanvasProps {
  view: MapView
}

export function MapCanvas({ view }: MapCanvasProps): ReactElement {
  const { t } = useApp()
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<WayMap | null>(null)
  const first = useRef(view)
  const [isMoved, setMoved] = useState(false)
  const [isChoosing, setChoosing] = useState(false)

  useEffect(() => {
    if (!box.current) return
    map.current = heldMap.hold(box.current, first.current, setMoved)
    return () => {
      map.current = null
      heldMap.leave()
    }
  }, [])
  useEffect(() => map.current?.show(view))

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
            onClick={() => map.current?.comeBack()}
          >
            <Icon name="crosshair" />
          </button>
        )}
      </div>
      <MapSheet open={isChoosing} covered={view.covered.bottom} onClose={() => setChoosing(false)} />
    </>
  )
}
