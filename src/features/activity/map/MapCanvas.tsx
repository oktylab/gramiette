'use client'
import 'maplibre-gl/dist/maplibre-gl.css'
import { type ReactElement, useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { Place } from '@/rules/activity/distance'
import { MapSheet } from './MapSheet'
import { type MapView, WayMap } from './WayMap'

interface MapCanvasProps {
  view: MapView
  /** where it opens before a place is known */
  start: Place | null
}

export function MapCanvas({ view, start }: MapCanvasProps): ReactElement {
  const { t } = useApp()
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<WayMap | null>(null)
  const first = useRef({ view, start })
  const [isMoved, setMoved] = useState(false)
  const [isChoosing, setChoosing] = useState(false)

  useEffect(() => {
    if (!box.current) return
    const own = new WayMap(box.current, first.current.view, first.current.start, setMoved)
    map.current = own
    return () => {
      map.current = null
      own.remove()
    }
  }, [])
  useEffect(() => map.current?.show(view))

  return (
    <>
      <div ref={box} className="act-map" />
      <div className="act-corner">
        <button type="button" className="iconbtn" aria-label={t('act.map')} onClick={() => setChoosing(true)}>
          <Icon name="layers" />
        </button>
        {isMoved && (
          <button
            type="button"
            className="iconbtn"
            aria-label={t(view.isLive ? 'act.map.here' : 'act.map.whole')}
            onClick={() => map.current?.comeBack()}
          >
            <Icon name="crosshair" />
          </button>
        )}
      </div>
      <MapSheet open={isChoosing} onClose={() => setChoosing(false)} />
    </>
  )
}
