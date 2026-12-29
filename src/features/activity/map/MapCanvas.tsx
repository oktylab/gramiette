'use client'
import 'maplibre-gl/dist/maplibre-gl.css'
import { type ReactElement, useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { Place } from '@/rules/activity/distance'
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
  const [isAway, setAway] = useState(false)

  useEffect(() => {
    if (!box.current) return
    const own = new WayMap(box.current, first.current.view, first.current.start, setAway)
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
      {isAway && (
        <button
          type="button"
          className="iconbtn act-here"
          aria-label={t('act.map.here')}
          onClick={() => map.current?.comeBack()}
        >
          <Icon name="crosshair" />
        </button>
      )}
    </>
  )
}
